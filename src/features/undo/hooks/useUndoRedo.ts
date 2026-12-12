import { recordAppEvent } from '../../app-events/api/appEvents.ts'
import { useRef, useState, useSyncExternalStore } from 'react'
import type { BoardTask } from '../../board/types/board.ts'
import { BUDDY_CHANGES_LABEL } from '../types/undo.ts'
import type { RoutineHistory, TaskChanges, TaskSnapshot, UndoDirection, UndoRedoControls } from '../types/undo.ts'
import {
  afterRedo,
  afterUndo,
  describeChanges,
  diffTasks,
  EMPTY_HISTORY,
  failureMessage,
  redoRequest,
  toSnapshot,
  undoRequest,
  withoutCategory,
  withStep,
} from '../utils/undoHistory.ts'

/*
 * Undo/redo store (specs/F018 research R1). Module-level, like useUserSettings, so the history
 * survives page, date and tab switches and is dropped on sign-out. One history per routine key.
 */

const listeners = new Set<() => void>()
let histories = new Map<string, RoutineHistory>()

function getHistory(key: string | null): RoutineHistory {
  return (key && histories.get(key)) || EMPTY_HISTORY
}

function setHistory(key: string, history: RoutineHistory) {
  histories = new Map(histories).set(key, history)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

type RoutineView = { id?: string; tasks?: BoardTask[] }

function snapshotsOf(routine: RoutineView): TaskSnapshot[] {
  return (routine.tasks ?? []).flatMap((task) => toSnapshot(task) ?? [])
}

/**
 * Records what a change did: the diff of the routine shown before it and the routine reloaded after it.
 * Nothing is recorded without a key, for a routine with no saved plan (R6), or when nothing differs.
 */
export function recordUndoStep(key: string | null, before: RoutineView | null, after: RoutineView, label?: string): void {
  if (!key || !before?.id) return
  const changes = diffTasks(snapshotsOf(before), snapshotsOf(after))
  if (changes.length === 0) return
  setHistory(key, withStep(getHistory(key), { label: label ?? describeChanges(changes), changes }))
}

/** Sign-out and session loss: forget every history. */
export function clearUndoHistory(): void {
  histories = new Map()
  listeners.forEach((listener) => listener())
}

/** A category was deleted: its id can no longer be sent, so every history drops it. */
export function clearCategoryInUndoHistory(categoryId: string): void {
  histories = new Map([...histories].map(([key, history]) => [key, withoutCategory(history, categoryId)]))
  listeners.forEach((listener) => listener())
}

type Options = {
  /** Saves one step atomically; resolves with the created ids in request order. */
  apply: (changes: TaskChanges) => Promise<string[]>
  /** Shows what the server has again. Not recorded. */
  reload: () => Promise<unknown>
  /** Another change of this routine is saving. */
  blocked: boolean
  /** Who undoes; undoing Buddy's changes is reported for analytics. */
  userId?: string
}

const PAST_TENSE: Record<UndoDirection, string> = { undo: 'Undone', redo: 'Redone' }

export function useUndoRedo(key: string | null, { apply, reload, blocked, userId }: Options): UndoRedoControls {
  const history = useSyncExternalStore(subscribe, () => getHistory(key))
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const running = useRef(false)

  const nextUndo = history.undo.at(-1)
  const nextRedo = history.redo.at(-1)

  const run = async (direction: UndoDirection) => {
    const step = direction === 'undo' ? getHistory(key).undo.at(-1) : getHistory(key).redo.at(-1)
    if (!key || !step || blocked || running.current) return
    running.current = true
    setBusy(true)
    setNotice(null)
    setError(null)
    try {
      const createdIds = await apply(direction === 'undo' ? undoRequest(step) : redoRequest(step))
      const commit = direction === 'undo' ? afterUndo : afterRedo
      setHistory(key, commit(getHistory(key), step, createdIds))
      setNotice(`${PAST_TENSE[direction]}: ${step.label}`)
      if (direction === 'undo' && step.label === BUDDY_CHANGES_LABEL && userId) recordAppEvent(userId, 'BUDDY_UNDONE')
    } catch (failure) {
      setError(failureMessage(direction, failure))
    }
    try {
      await reload()
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return {
    canUndo: Boolean(nextUndo),
    canRedo: Boolean(nextRedo),
    undoLabel: nextUndo?.label ?? null,
    redoLabel: nextRedo?.label ?? null,
    busy,
    blocked,
    undo: () => run('undo'),
    redo: () => run('redo'),
    notice,
    error,
    dismissNotice: () => setNotice(null),
    dismissError: () => setError(null),
  }
}
