import { useEffect, useRef, useState } from 'react'
import type { BoardTask } from '../../board/types/board.ts'
import { recordUndoStep, useUndoRedo } from '../../undo/hooks/useUndoRedo.ts'
import { undoKey } from '../../undo/utils/undoHistory.ts'
import {
  applyDailyTaskChanges,
  createDailyTasks,
  deleteDailyTasks,
  ensureDailyRoutine,
  fetchDailyRoutine,
  resetDailyRoutine,
  submitDailyRoutineChat,
  updateDailyTasks,
} from '../api/dailyRoutineTasks.ts'
import type { DailyRoutine } from '../types/dailyRoutine.ts'

type Options = {
  /** Called after a plan change that reloads the plan (not after "mark as done" or Buddy). */
  onChanged?: () => unknown
}

type ChangeOptions = {
  /** Names the undo step; default: described from the diff. */
  label?: string
  /** Default true: tell the owner after the reload. */
  notify?: boolean
}

/** The plan (daily routine) for one day and every action on it. `userId` is undefined until sign-in is known. */
export function useDailyPlan(userId: string | undefined, date: string, { onChanged }: Options = {}) {
  const [routine, setRoutine] = useState<DailyRoutine | null>(null)
  // Exposed for a future error banner; the page doesn't show it yet.
  const [loadError, setLoadError] = useState<unknown>(null)
  // F012 Reset day: request in flight, and a failure for one date (hidden on other dates).
  const [isResetting, setIsResetting] = useState(false)
  const [resetFailure, setResetFailure] = useState<string | null>(null)

  // The routine on screen: the "before" of the next recorded change (F018).
  const shownRef = useRef<DailyRoutine | null>(null)
  const [savingCount, setSavingCount] = useState(0)
  const historyKey = userId ? undoKey(userId, 'daily', date) : null

  const show = (next: DailyRoutine) => {
    shownRef.current = next
    setRoutine(next)
  }

  /** Reloads the plan. With `record`, the difference to what was shown becomes an undo step. */
  const refresh = async (record?: { label?: string }) => {
    if (!userId) {
      return
    }
    try {
      const next = await fetchDailyRoutine(userId, date)
      if (record && shownRef.current?.date === next.date) {
        recordUndoStep(historyKey, shownRef.current, next, record.label)
      }
      show(next)
      setLoadError(null)
    } catch (error) {
      console.error('Failed to fetch daily routine:', error)
      setLoadError(error)
      show({ date, tasks: [] })
    }
  }

  useEffect(() => {
    refresh()
  }, [date, userId])

  /** Every plan change: runs the action, then a recorded reload, then tells the owner. Blocks undo/redo meanwhile. */
  const change = async <T>(action: () => Promise<T>, { label, notify = true }: ChangeOptions = {}): Promise<T> => {
    setSavingCount((count) => count + 1)
    try {
      const result = await action()
      await refresh({ label })
      if (notify) {
        await onChanged?.()
      }
      return result
    } finally {
      setSavingCount((count) => count - 1)
    }
  }

  const completedOf = (id: string | undefined) => shownRef.current?.tasks?.find((current) => current.id === id)?.completed ?? false

  const submitTask = (mode: 'create' | 'edit', task: BoardTask) =>
    change(async () => {
      let routineId = shownRef.current?.id
      if (!routineId) {
        // No real DailyRoutine yet for this date (only happens for non-today
        // dates that haven't been touched) — create it now, cloning from the
        // default routine. Shown first, so the undo step holds only the new task (F018 R6).
        const ensured = await ensureDailyRoutine(userId as string, date)
        show(ensured)
        routineId = ensured.id
      }

      if (mode === 'create') {
        return createDailyTasks(routineId as string, [{ ...task, completed: false }])
      }
      return updateDailyTasks([{ ...task, completed: completedOf(task.id) }])
    })

  const persistTasks = (updatedTasks: BoardTask | BoardTask[]) => {
    const tasks = Array.isArray(updatedTasks) ? updatedTasks : [updatedTasks]
    // Preserve existing completed status for each task
    return change(() => updateDailyTasks(tasks.map((task) => ({ ...task, completed: completedOf(task.id) }))))
  }

  const deleteTask = async (task: BoardTask) => {
    if (!task?.id) {
      return
    }
    try {
      await change(() => deleteDailyTasks([task.id as string]))
    } catch (error) {
      console.error('Failed to delete task:', error)
    }
  }

  const toggleComplete = (task: BoardTask) =>
    change(
      () =>
        updateDailyTasks([
          {
            id: task.id,
            name: task.name,
            description: task.description,
            startTime: task.startTime,
            durationMinutes: task.durationMinutes,
            completed: !task.completed,
          },
        ]),
      { notify: false },
    )

  const cleanUp = async () => {
    const taskIds = (shownRef.current?.tasks ?? []).map((task) => task.id).filter(Boolean) as string[]
    if (taskIds.length === 0) {
      return
    }
    await change(() => deleteDailyTasks(taskIds), { label: 'Clean up' })
  }

  // F012: replace the plan with a fresh copy of the default routine; the reflection is not touched.
  const resetDay = async () => {
    setIsResetting(true)
    setResetFailure(null)
    try {
      await change(() => resetDailyRoutine(userId as string, date), { label: 'Reset day' })
    } catch (error) {
      console.error('Failed to reset the day:', error)
      setResetFailure(date)
    } finally {
      setIsResetting(false)
    }
  }

  // F018: one Buddy reply that changes the plan is one undo step. The page reloads the reflection itself, if it needs to.
  const sendToBuddy = (message: string) =>
    change(() => submitDailyRoutineChat(userId as string, shownRef.current as DailyRoutine, date, message), {
      label: "Buddy's changes",
      notify: false,
    })

  const history = useUndoRedo(historyKey, {
    apply: (changes) => applyDailyTaskChanges(userId as string, date, changes),
    reload: () => refresh(),
    blocked: savingCount > 0,
  })

  return { routine, loadError, isResetting, resetFailure, refresh, history, submitTask, persistTasks, deleteTask, toggleComplete, cleanUp, resetDay, sendToBuddy }
}
