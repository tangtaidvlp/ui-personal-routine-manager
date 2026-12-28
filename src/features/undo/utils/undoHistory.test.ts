import { describe, expect, it } from 'vitest'
import { ApiError } from '../../../lib/api.ts'
import type { RoutineHistory, TaskSnapshot, UndoStep } from '../types/undo.ts'
import {
  afterRedo,
  afterUndo,
  describeChanges,
  diffTasks,
  EMPTY_HISTORY,
  failureMessage,
  MAX_UNDO_STEPS,
  redoRequest,
  toSnapshot,
  undoKey,
  undoRequest,
  withoutCategory,
  withStep,
} from './undoHistory.ts'

const snap = (id: string, patch: Partial<TaskSnapshot> = {}): TaskSnapshot => ({
  id,
  name: `Task ${id}`,
  description: null,
  startTime: '09:00',
  durationMinutes: 30,
  color: null,
  overlay: false,
  categoryId: null,
  ...patch,
})

const step = (label: string, changes: UndoStep['changes']): UndoStep => ({ label, changes })

describe('undoKey', () => {
  it('joins user, scope and routine', () => {
    expect(undoKey('u1', 'daily', '2026-03-01')).toBe('u1:daily:2026-03-01')
    expect(undoKey('u1', 'default', 'weekend')).toBe('u1:default:weekend')
  })
})

describe('toSnapshot', () => {
  it('is null without an id', () => {
    expect(toSnapshot({ name: 'x', startTime: '09:00', durationMinutes: 30 })).toBeNull()
  })

  it('normalises description, colour and overlay and drops endTime', () => {
    expect(toSnapshot({ id: 'a', name: 'x', description: '', startTime: '09:00', endTime: '09:30', durationMinutes: 30 })).toEqual({
      id: 'a', name: 'x', description: null, startTime: '09:00', durationMinutes: 30, color: null, overlay: false, categoryId: null,
    })
    expect(toSnapshot({ id: 'a', name: 'x', startTime: '09:00', durationMinutes: 30 })?.description).toBeNull()
  })

  it('keeps completed only when it is a boolean', () => {
    const base = { id: 'a', name: 'x', startTime: '09:00', durationMinutes: 30 }
    expect(toSnapshot({ ...base, completed: false })).toHaveProperty('completed', false)
    expect(toSnapshot(base)).not.toHaveProperty('completed')
  })
})

describe('diffTasks', () => {
  it('finds nothing when nothing differs, treating null and undefined alike', () => {
    expect(diffTasks([snap('a')], [snap('a')])).toEqual([])
    expect(diffTasks([snap('a')], [{ ...snap('a'), color: undefined as unknown as null }])).toEqual([])
  })

  it.each([
    ['name', { name: 'Other' }],
    ['description', { description: 'Notes' }],
    ['startTime', { startTime: '10:00' }],
    ['durationMinutes', { durationMinutes: 45 }],
    ['color', { color: 'green' }],
    ['overlay', { overlay: true }],
    ['completed', { completed: true }],
  ])('finds a changed %s', (_field, patch) => {
    expect(diffTasks([snap('a')], [snap('a', patch)])).toHaveLength(1)
  })

  it('orders removed and changed in before order, then added in after order', () => {
    const changes = diffTasks(
      [snap('a'), snap('b'), snap('c')],
      [snap('n1'), snap('c', { name: 'C2' }), snap('a'), snap('n2')],
    )
    expect(changes.map(({ before, after }) => [before?.id ?? null, after?.id ?? null])).toEqual([
      ['b', null],
      ['c', 'c'],
      [null, 'n1'],
      [null, 'n2'],
    ])
  })
})

describe('describeChanges', () => {
  const one = (before: TaskSnapshot | null, after: TaskSnapshot | null) => describeChanges([{ before, after }])

  it('names a single change', () => {
    expect(one(null, snap('a', { name: 'Gym' }))).toBe('Add "Gym"')
    expect(one(snap('a', { name: 'Gym' }), null)).toBe('Delete "Gym"')
    expect(one(snap('a', { name: 'Gym' }), snap('a', { name: 'Gym', startTime: '10:00' }))).toBe('Move "Gym"')
    expect(one(snap('a', { name: 'Gym' }), snap('a', { name: 'Gym', durationMinutes: 60 }))).toBe('Resize "Gym"')
    expect(one(snap('a', { name: 'Gym', completed: false }), snap('a', { name: 'Gym', completed: true }))).toBe('Mark "Gym" done')
    expect(one(snap('a', { name: 'Gym', completed: true }), snap('a', { name: 'Gym', completed: false }))).toBe('Mark "Gym" not done')
    expect(one(snap('a', { name: 'Gym' }), snap('a', { name: 'Gym', color: 'green' }))).toBe('Edit "Gym"')
  })

  it('counts several changes', () => {
    const moved = (id: string) => ({ before: snap(id), after: snap(id, { startTime: '11:00' }) })
    expect(describeChanges([moved('a'), moved('b'), moved('c')])).toBe('Move 3 tasks')
    expect(describeChanges([moved('a'), { before: null, after: snap('n') }])).toBe('Change 2 tasks')
  })
})

describe('withStep', () => {
  const some = step('s', [{ before: null, after: snap('a') }])

  it('pushes and clears redo', () => {
    const next = withStep({ undo: [], redo: [some] }, some)
    expect(next).toEqual({ undo: [some], redo: [] })
  })

  it('keeps the newest steps', () => {
    let history: RoutineHistory = EMPTY_HISTORY
    for (let i = 0; i < MAX_UNDO_STEPS + 3; i++) history = withStep(history, step(`s${i}`, some.changes))
    expect(history.undo).toHaveLength(MAX_UNDO_STEPS)
    expect(history.undo[0].label).toBe('s3')
    expect(history.undo.at(-1)?.label).toBe(`s${MAX_UNDO_STEPS + 2}`)
  })
})

describe('undoRequest and redoRequest', () => {
  const mixed = step('mixed', [
    { before: null, after: snap('added') },
    { before: snap('removed'), after: null },
    { before: snap('changed', { startTime: '08:00' }), after: snap('changed', { startTime: '09:00' }) },
  ])

  it('undo inverts each change', () => {
    const request = undoRequest(mixed)
    expect(request.delete).toEqual(['added'])
    expect(request.create).toHaveLength(1)
    expect(request.create[0]).not.toHaveProperty('id')
    expect(request.create[0].name).toBe('Task removed')
    expect(request.update).toEqual([expect.objectContaining({ id: 'changed', startTime: '08:00' })])
  })

  it('redo applies each change again', () => {
    const request = redoRequest(mixed)
    expect(request.delete).toEqual(['removed'])
    expect(request.create[0]).not.toHaveProperty('id')
    expect(request.create[0].name).toBe('Task added')
    expect(request.update).toEqual([expect.objectContaining({ id: 'changed', startTime: '09:00' })])
  })
})

describe('afterUndo and afterRedo', () => {
  const deleted = step('Delete', [{ before: snap('old'), after: null }])
  const earlier = step('Edit', [{ before: snap('old', { name: 'A' }), after: snap('old', { name: 'B' }) }])

  it('undo moves the step to redo and remaps restored ids everywhere', () => {
    const next = afterUndo({ undo: [earlier, deleted], redo: [] }, deleted, ['new'])
    expect(next.undo).toHaveLength(1)
    expect(next.undo[0].changes[0].before?.id).toBe('new')
    expect(next.undo[0].changes[0].after?.id).toBe('new')
    expect(next.redo[0].changes[0].before?.id).toBe('new')
    expect(redoRequest(next.redo[0]).delete).toEqual(['new'])
  })

  it('redo moves the step back to undo and remaps re-added ids', () => {
    const added = step('Add', [{ before: null, after: snap('gone') }])
    const next = afterRedo({ undo: [], redo: [added] }, added, ['fresh'])
    expect(next.redo).toEqual([])
    expect(next.undo[0].changes[0].after?.id).toBe('fresh')
  })

  it('leaves a step recorded during the undo where it is', () => {
    const newer = step('Newer', [{ before: null, after: snap('z') }])
    const next = afterUndo({ undo: [earlier, deleted, newer], redo: [] }, deleted, ['new'])
    expect(next.undo.map((s) => s.label)).toEqual(['Edit', 'Newer'])
    expect(next.redo.map((s) => s.label)).toEqual(['Delete'])
  })

  it("does not repopulate a cleared history", () => {
    expect(afterUndo(EMPTY_HISTORY, deleted, ['new'])).toEqual(EMPTY_HISTORY)
    expect(afterRedo(EMPTY_HISTORY, deleted, ['new'])).toEqual(EMPTY_HISTORY)
  })

  it('maps created ids in request order', () => {
    const two = step('Two', [{ before: snap('x'), after: null }, { before: snap('y'), after: null }])
    const next = afterUndo({ undo: [two], redo: [] }, two, ['nx', 'ny'])
    expect(next.redo[0].changes.map((change) => change.before?.id)).toEqual(['nx', 'ny'])
  })
})

describe('failureMessage', () => {
  it('shows the server message for a 4xx', () => {
    expect(failureMessage('undo', new ApiError(409, 'A time slot can hold at most 3 tasks.'))).toBe(
      "Couldn't undo: A time slot can hold at most 3 tasks.",
    )
    expect(failureMessage('redo', new ApiError(404, 'Task not found'))).toBe("Couldn't redo: Task not found")
  })

  it('stays generic for anything else', () => {
    expect(failureMessage('undo', new ApiError(0, 'offline'))).toBe("Couldn't undo. Try again.")
    expect(failureMessage('undo', new ApiError(500, 'boom'))).toBe("Couldn't undo. Try again.")
    expect(failureMessage('redo', new Error('x'))).toBe("Couldn't redo. Try again.")
  })
})

describe('withoutCategory', () => {
  const history: RoutineHistory = {
    undo: [step('a', [{ before: snap('1', { categoryId: 'c1' }), after: snap('1', { categoryId: 'c2' }) }])],
    redo: [step('b', [{ before: null, after: snap('2', { categoryId: 'c1' }) }, { before: snap('3'), after: null }])],
  }

  it('clears the category from every snapshot of both stacks', () => {
    const next = withoutCategory(history, 'c1')
    expect(next.undo[0].changes[0]).toEqual({ before: snap('1'), after: snap('1', { categoryId: 'c2' }) })
    expect(next.redo[0].changes).toEqual([{ before: null, after: snap('2') }, { before: snap('3'), after: null }])
  })

  it('returns the same history when nothing uses the category', () => {
    expect(withoutCategory(history, 'zzz')).toBe(history)
  })
})

describe('linked to-do (F030)', () => {
  const linked = snap('a', { todoId: 'todo-1' })

  it('keeps todoId in the snapshot', () => {
    expect(toSnapshot({ id: 'a', name: 'x', startTime: '09:00', durationMinutes: 30, todoId: 'todo-1' })?.todoId).toBe('todo-1')
  })

  it('is not a change on its own', () => {
    expect(diffTasks([linked], [snap('a', { todoId: null })])).toEqual([])
  })

  it('is sent when the task is re-created', () => {
    expect(undoRequest(step('s', [{ before: linked, after: null }])).create[0].todoId).toBe('todo-1')
    expect(redoRequest(step('s', [{ before: null, after: linked }])).create[0].todoId).toBe('todo-1')
  })

  it('is never sent on an update', () => {
    const change = step('s', [{ before: linked, after: snap('a', { todoId: 'todo-1', startTime: '10:00' }) }])
    expect(undoRequest(change).update[0]).not.toHaveProperty('todoId')
    expect(redoRequest(change).update[0]).not.toHaveProperty('todoId')
  })
})
