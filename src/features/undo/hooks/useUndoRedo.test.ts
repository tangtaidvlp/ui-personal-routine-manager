// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../lib/api.ts'
import type { BoardTask } from '../../board/types/board.ts'
import { recordAppEvent } from '../../app-events/api/appEvents.ts'
import { BUDDY_CHANGES_LABEL } from '../types/undo.ts'
import { clearUndoHistory, recordUndoStep, useUndoRedo } from './useUndoRedo.ts'

vi.mock('../../app-events/api/appEvents.ts')

const task = (id: string | undefined, patch: Partial<BoardTask> = {}): BoardTask => ({
  id, name: `Task ${id}`, startTime: '09:00', durationMinutes: 30, ...patch,
})
const routine = (...tasks: BoardTask[]) => ({ id: 'r1', tasks })

afterEach(() => {
  vi.mocked(recordAppEvent).mockClear()
  act(() => clearUndoHistory())
})

function setup(key: string | null = 'k1', { blocked = false, apply = vi.fn().mockResolvedValue([]) } = {}) {
  const reload = vi.fn().mockResolvedValue(undefined)
  const hook = renderHook(() => useUndoRedo(key, { apply, reload, blocked, userId: 'u1' }))
  return { ...hook, apply, reload }
}

const record = (...args: Parameters<typeof recordUndoStep>) => act(() => recordUndoStep(...args))

describe('recordUndoStep', () => {
  it('ignores a null key, a before without id and an empty diff', () => {
    const { result } = setup()
    record(null, routine(), routine(task('a')))
    record('k1', { tasks: [] }, routine(task('a')))
    record('k1', null, routine(task('a')))
    record('k1', routine(task('a')), routine(task('a')))
    expect(result.current.canUndo).toBe(false)
  })

  it('records with the derived label or the given one', () => {
    const { result } = setup()
    record('k1', routine(), routine(task('a', { name: 'Gym' })))
    expect(result.current.undoLabel).toBe('Add "Gym"')
    record('k1', routine(task('a', { name: 'Gym' })), routine(), 'Clean up')
    expect(result.current.undoLabel).toBe('Clean up')
  })

  it('keeps routines apart', () => {
    const { result } = setup('k1')
    const other = setup('k2')
    record('k1', routine(), routine(task('a')))
    expect(result.current.canUndo).toBe(true)
    expect(other.result.current.canUndo).toBe(false)
  })
})

describe('undo and redo', () => {
  it('undo applies the inverse, moves the step to redo, tells the user and reloads', async () => {
    const { result, apply, reload } = setup()
    record('k1', routine(), routine(task('a', { name: 'Gym' })))
    await act(() => result.current.undo())
    expect(apply).toHaveBeenCalledWith({ create: [], update: [], delete: ['a'] })
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(true)
    expect(result.current.notice).toBe('Undone: Add "Gym"')
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('a failed undo shows the error, keeps the history and still reloads', async () => {
    const { result, reload } = setup('k1', { apply: vi.fn().mockRejectedValue(new ApiError(409, 'Slot full')) })
    record('k1', routine(), routine(task('a')))
    await act(() => result.current.undo())
    expect(result.current.error).toBe("Couldn't undo: Slot full")
    expect(result.current.canUndo).toBe(true)
    expect(result.current.canRedo).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('does nothing while blocked', async () => {
    const { result, apply } = setup('k1', { blocked: true })
    record('k1', routine(), routine(task('a')))
    await act(() => result.current.undo())
    expect(apply).not.toHaveBeenCalled()
  })

  it('redo remaps the id of a task that undo re-created', async () => {
    const apply = vi.fn().mockResolvedValueOnce(['new-a']).mockResolvedValue([])
    const { result } = setup('k1', { apply })
    record('k1', routine(task('a', { name: 'Gym' })), routine(), undefined)
    await act(() => result.current.undo())
    expect(apply).toHaveBeenLastCalledWith({ create: [expect.objectContaining({ name: 'Gym' })], update: [], delete: [] })
    await act(() => result.current.redo())
    expect(apply).toHaveBeenLastCalledWith({ create: [], update: [], delete: ['new-a'] })
    expect(result.current.notice).toBe('Redone: Delete "Gym"')
    expect(result.current.canUndo).toBe(true)
  })

  it("undoes a Buddy step of 2 adds and 1 move in one request", async () => {
    const { result, apply } = setup()
    record(
      'k1',
      routine(task('m')),
      routine(task('m', { startTime: '10:00' }), task('n1'), task('n2')),
      "Buddy's changes",
    )
    await act(() => result.current.undo())
    expect(apply).toHaveBeenCalledTimes(1)
    const request = apply.mock.calls[0][0]
    expect(request.delete).toEqual(['n1', 'n2'])
    expect(request.update).toEqual([expect.objectContaining({ id: 'm', startTime: '09:00' })])
    expect(result.current.notice).toBe("Undone: Buddy's changes")
  })
})

describe('clearUndoHistory', () => {
  it('empties every history', () => {
    const { result } = setup()
    record('k1', routine(), routine(task('a')))
    act(() => clearUndoHistory())
    expect(result.current.canUndo).toBe(false)
  })
})

describe('BUDDY_UNDONE event', () => {
  const setupStep = (label?: string) => {
    const hook = setup()
    record('k1', routine(), routine(task('a')), label)
    return hook
  }

  it('is sent once when a Buddy step is undone, not when it is redone', async () => {
    const { result } = setupStep(BUDDY_CHANGES_LABEL)
    await act(() => result.current.undo())
    expect(recordAppEvent).toHaveBeenCalledTimes(1)
    expect(recordAppEvent).toHaveBeenCalledWith('u1', 'BUDDY_UNDONE')
    await act(() => result.current.redo())
    expect(recordAppEvent).toHaveBeenCalledTimes(1)
  })

  it('is not sent for the user\'s own step', async () => {
    const { result } = setupStep()
    await act(() => result.current.undo())
    expect(recordAppEvent).not.toHaveBeenCalled()
  })
})
