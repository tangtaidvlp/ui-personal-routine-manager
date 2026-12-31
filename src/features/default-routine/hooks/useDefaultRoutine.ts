import { useCallback, useEffect, useRef, useState } from 'react'
import { routineTypesIn, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { recordAppEvent } from '../../app-events/api/appEvents.ts'
import { BUDDY_CHANGES_LABEL } from '../../undo/types/undo.ts'
import { recordUndoStep, useUndoRedo } from '../../undo/hooks/useUndoRedo.ts'
import { undoKey } from '../../undo/utils/undoHistory.ts'
import { fetchDefaultRoutine } from '../api/defaultRoutine.ts'
import { applyDefaultTaskChanges, createDefaultTasks, deleteDefaultTasks, updateDefaultTasks } from '../api/defaultRoutineTasks.ts'
import type { DefaultRoutine, RoutineTask } from '../types/routine.ts'

const LOAD_ERROR = "Couldn't load your routine."
// The board only ever shows what the server returned, so a failed save never looks saved.
const SAVE_ERROR = "Couldn't save that change."

export type TaskModalState = { mode: 'create' | 'edit'; draft: RoutineTask } | null

type RecordOptions = { label?: string }

const historyKeyFor = (userId: string | undefined) => (userId ? undoKey(userId, 'default', 'daily') : null)

/** The daily default routine with load/save error handling, shared by onboarding and the Default routine page. */
export function useDefaultRoutine(userId: string | undefined) {
  const [routine, setRoutine] = useState<DefaultRoutine | null>(null)
  const [routineError, setRoutineError] = useState<string | null>(null)
  const [taskModalState, setTaskModalState] = useState<TaskModalState>(null)

  // The routine on screen: the "before" of the next recorded change (F018).
  const shownRef = useRef<DefaultRoutine | null>(null)
  const [savingCount, setSavingCount] = useState(0)

  // On failure the last loaded routine stays on screen; it is never replaced by an empty one (FR-011, spec 002).
  const refreshRoutine = useCallback(
    async ({ keepError = false, record }: { keepError?: boolean; record?: RecordOptions } = {}) => {
      if (!userId) return
      try {
        const loaded = await fetchDefaultRoutine(userId)
        if (record) recordUndoStep(historyKeyFor(userId), shownRef.current, loaded, record.label)
        shownRef.current = loaded
        setRoutine(loaded)
        if (!keepError) setRoutineError(null)
      } catch (error) {
        console.error('Failed to fetch the daily routine:', error)
        // Keep a save error visible: it is the more important message.
        setRoutineError((current) => (current === SAVE_ERROR ? current : LOAD_ERROR))
      }
    },
    [userId],
  )

  const handleSaveError = useCallback(
    (error: unknown) => {
      console.error('Failed to save routine change:', error)
      setRoutineError(SAVE_ERROR)
      // Reload so the board shows what the server really has, but keep the message visible.
      void refreshRoutine({ keepError: true })
    },
    [refreshRoutine],
  )

  /** Every routine change: runs the action, then a recorded reload. Blocks undo/redo meanwhile. */
  const change = async <T>(action: () => Promise<T>): Promise<T> => {
    setSavingCount((count) => count + 1)
    try {
      const result = await action()
      await refreshRoutine({ record: {} })
      return result
    } finally {
      setSavingCount((count) => count - 1)
    }
  }

  const handleDeleteTask = async (task: { id?: string } | null | undefined) => {
    if (!task?.id) return
    const taskId = task.id
    try {
      await change(() => deleteDefaultTasks([taskId]))
    } catch (error) {
      handleSaveError(error)
    }
  }

  // The update endpoint always applies categoryId (null clears it), so a payload without one keeps the stored value.
  const withCategory = (task: RoutineTask): RoutineTask => {
    if ('categoryId' in task) return { ...task, categoryId: task.categoryId ?? null }
    const stored = shownRef.current?.tasks.find((current) => current.id === task.id)
    return { ...task, categoryId: stored?.categoryId ?? null }
  }

  const submitTask = (mode: 'create' | 'edit', task: RoutineTask) =>
    change(() =>
      mode === 'create' ? createDefaultTasks(shownRef.current?.id ?? '', [task]) : updateDefaultTasks([withCategory(task)]),
    ).then((result) => {
      if (userId) recordAppEvent(userId, 'ROUTINE_EDITED')
      return result
    })

  const persistTaskChange = (tasks: RoutineTask | RoutineTask[]) =>
    change(() => updateDefaultTasks((Array.isArray(tasks) ? tasks : [tasks]).map(withCategory))).then((result) => {
      if (userId) recordAppEvent(userId, 'ROUTINE_EDITED')
      return result
    })

  // F022: a Buddy reply that changed the daily routine reloads it as one undo step (F018).
  useBuddyChanges((changes) => {
    if (routineTypesIn(changes).includes('DAILY')) void refreshRoutine({ record: { label: BUDDY_CHANGES_LABEL } })
  })

  const history = useUndoRedo(historyKeyFor(userId), {
    apply: (changes) => applyDefaultTaskChanges(userId as string, changes),
    reload: () => refreshRoutine(),
    blocked: savingCount > 0,
    userId,
  })

  useEffect(() => {
    void refreshRoutine()
  }, [refreshRoutine])

  return {
    routine,
    routineError,
    refreshRoutine,
    handleSaveError,
    handleDeleteTask,
    submitTask,
    persistTaskChange,
    history,
    taskModalState,
    // Pre-select the routine's next round-robin colour (specs/F005 FR-004); the server assigns it if kept.
    openCreateTaskModal: (draft: RoutineTask) =>
      setTaskModalState({ mode: 'create', draft: { ...draft, color: draft.color ?? routine?.nextColor } }),
    openEditTaskModal: (task: RoutineTask) => setTaskModalState({ mode: 'edit', draft: task }),
    closeTaskModal: () => setTaskModalState(null),
  }
}
