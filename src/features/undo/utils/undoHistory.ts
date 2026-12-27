import { ApiError } from '../../../lib/api.ts'
import type { BoardTask } from '../../board/types/board.ts'
import type {
  RoutineHistory,
  TaskChange,
  TaskChanges,
  TaskInput,
  TaskSnapshot,
  UndoDirection,
  UndoStep,
} from '../types/undo.ts'

export const MAX_UNDO_STEPS = 10

export const EMPTY_HISTORY: RoutineHistory = { undo: [], redo: [] }

export function undoKey(userId: string, scope: 'daily' | 'default', routine: string): string {
  return `${userId}:${scope}:${routine}`
}

/** The task as the server returned it, or null when it has no id yet. */
export function toSnapshot(task: BoardTask): TaskSnapshot | null {
  if (!task.id) return null
  return {
    id: task.id,
    name: task.name,
    description: task.description || null,
    startTime: task.startTime,
    durationMinutes: task.durationMinutes,
    color: task.color ?? null,
    overlay: task.overlay ?? false,
    categoryId: task.categoryId ?? null,
    ...(typeof task.completed === 'boolean' ? { completed: task.completed } : {}),
    ...(task.todoId ? { todoId: task.todoId } : {}),
  }
}

const FIELDS = ['name', 'description', 'startTime', 'durationMinutes', 'color', 'overlay', 'categoryId', 'completed'] as const
type Field = (typeof FIELDS)[number]

function changedFields(before: TaskSnapshot, after: TaskSnapshot): Field[] {
  return FIELDS.filter((field) => (before[field] ?? null) !== (after[field] ?? null))
}

/** Removed and changed tasks in `before` order, then added tasks in `after` order. */
export function diffTasks(before: TaskSnapshot[], after: TaskSnapshot[]): TaskChange[] {
  const afterById = new Map(after.map((task) => [task.id, task]))
  const beforeIds = new Set(before.map((task) => task.id))
  const changes: TaskChange[] = []
  for (const task of before) {
    const next = afterById.get(task.id)
    if (!next) changes.push({ before: task, after: null })
    else if (changedFields(task, next).length > 0) changes.push({ before: task, after: next })
  }
  for (const task of after) {
    if (!beforeIds.has(task.id)) changes.push({ before: null, after: task })
  }
  return changes
}

const TIME_FIELDS: readonly Field[] = ['startTime', 'durationMinutes']

function isTimeOnly(change: TaskChange): boolean {
  return Boolean(change.before && change.after) && changedFields(change.before!, change.after!).every((field) => TIME_FIELDS.includes(field))
}

function describeOne({ before, after }: TaskChange): string {
  if (!before && after) return `Add "${after.name}"`
  if (before && !after) return `Delete "${before.name}"`
  const [from, to] = [before as TaskSnapshot, after as TaskSnapshot]
  const fields = changedFields(from, to)
  if (fields.length === 1 && fields[0] === 'completed') return `Mark "${to.name}" ${to.completed ? 'done' : 'not done'}`
  if (fields.length === 1 && fields[0] === 'startTime') return `Move "${to.name}"`
  if (fields.every((field) => TIME_FIELDS.includes(field))) return `Resize "${to.name}"`
  return `Edit "${to.name}"`
}

/** The default label of a step, from what it changed. */
export function describeChanges(changes: TaskChange[]): string {
  if (changes.length === 1) return describeOne(changes[0])
  return changes.every(isTimeOnly) ? `Move ${changes.length} tasks` : `Change ${changes.length} tasks`
}

export function withStep(history: RoutineHistory, step: UndoStep): RoutineHistory {
  return { undo: [...history.undo, step].slice(-MAX_UNDO_STEPS), redo: [] }
}

function toInput({ id: _id, ...input }: TaskSnapshot): TaskInput {
  return input
}

/** Builds the request that moves every task of the step to `target`'s side. */
function requestFor(step: UndoStep, target: 'before' | 'after'): TaskChanges {
  const request: TaskChanges = { create: [], update: [], delete: [] }
  const other = target === 'before' ? 'after' : 'before'
  for (const change of step.changes) {
    const wanted = change[target]
    const current = change[other]
    if (wanted && current) {
      const { todoId: _todoId, ...input } = toInput(wanted)
      request.update.push({ ...input, id: current.id })
    }
    else if (wanted) request.create.push(toInput(wanted))
    else if (current) request.delete.push(current.id)
  }
  return request
}

export const undoRequest = (step: UndoStep): TaskChanges => requestFor(step, 'before')
export const redoRequest = (step: UndoStep): TaskChanges => requestFor(step, 'after')

function remapSnapshot(snapshot: TaskSnapshot | null, ids: Map<string, string>): TaskSnapshot | null {
  return snapshot && ids.has(snapshot.id) ? { ...snapshot, id: ids.get(snapshot.id) as string } : snapshot
}

function remapHistory(history: RoutineHistory, ids: Map<string, string>): RoutineHistory {
  if (ids.size === 0) return history
  const remapStep = (step: UndoStep): UndoStep => ({
    ...step,
    changes: step.changes.map(({ before, after }) => ({ before: remapSnapshot(before, ids), after: remapSnapshot(after, ids) })),
  })
  return { undo: history.undo.map(remapStep), redo: history.redo.map(remapStep) }
}

/** A deleted category can't be sent back (the server answers "Unknown category"): clear it from every snapshot. */
export function withoutCategory(history: RoutineHistory, categoryId: string): RoutineHistory {
  let changed = false
  const clear = (snapshot: TaskSnapshot | null): TaskSnapshot | null => {
    if (snapshot?.categoryId !== categoryId) return snapshot
    changed = true
    return { ...snapshot, categoryId: null }
  }
  const clearStep = (step: UndoStep): UndoStep => ({
    ...step,
    changes: step.changes.map(({ before, after }) => ({ before: clear(before), after: clear(after) })),
  })
  const next = { undo: history.undo.map(clearStep), redo: history.redo.map(clearStep) }
  return changed ? next : history
}

/** Old id to new id for the tasks the request created, in request order. */
function createdIdMap(step: UndoStep, side: 'before' | 'after', createdIds: string[]): Map<string, string> {
  const oldIds = step.changes.flatMap(({ before, after }) => {
    const created = side === 'before' ? (after ? null : before) : before ? null : after
    return created ? [created.id] : []
  })
  return new Map(oldIds.flatMap((oldId, index) => (createdIds[index] ? [[oldId, createdIds[index]] as const] : [])))
}

/** Moves `step` between stacks by identity. A step no longer in `from` (history changed or cleared meanwhile) stays out. */
function moveStep(history: RoutineHistory, step: UndoStep, from: 'undo' | 'redo'): RoutineHistory | null {
  if (!history[from].includes(step)) return null
  const to = from === 'undo' ? 'redo' : 'undo'
  return { ...history, [from]: history[from].filter((other) => other !== step), [to]: [...history[to], step] }
}

/** The step is undone: it moves to the redo stack and restored tasks get their new ids. */
export function afterUndo(history: RoutineHistory, step: UndoStep, createdIds: string[]): RoutineHistory {
  return remapHistory(moveStep(history, step, 'undo') ?? history, createdIdMap(step, 'before', createdIds))
}

/** The step is redone: it moves back to the undo stack and re-added tasks get their new ids. */
export function afterRedo(history: RoutineHistory, step: UndoStep, createdIds: string[]): RoutineHistory {
  return remapHistory(moveStep(history, step, 'redo') ?? history, createdIdMap(step, 'after', createdIds))
}

export function failureMessage(direction: UndoDirection, error: unknown): string {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return `Couldn't ${direction}: ${error.message}`
  }
  return `Couldn't ${direction}. Try again.`
}
