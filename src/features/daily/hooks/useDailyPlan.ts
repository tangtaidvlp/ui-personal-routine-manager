import { useEffect, useRef, useState } from 'react'
import { hasDay, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import type { BoardTask } from '../../board/types/board.ts'
import { recordUndoStep, useUndoRedo } from '../../undo/hooks/useUndoRedo.ts'
import { BUDDY_CHANGES_LABEL } from '../../undo/types/undo.ts'
import { undoKey } from '../../undo/utils/undoHistory.ts'
import {
  applyDailyTaskChanges,
  createDailyTasks,
  deleteDailyTasks,
  ensureDailyRoutine,
  fetchDailyRoutine,
  resetDailyRoutine,
  updateDailyTasks,
} from '../api/dailyRoutineTasks.ts'
import type { DailyRoutine } from '../types/dailyRoutine.ts'
import { nextCompleted, shownDone } from '../utils/taskDone.ts'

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

  // F028 Plan ahead: request in flight, and a failure for one date.
  const [isPlanning, setIsPlanning] = useState(false)
  const [planFailure, setPlanFailure] = useState<string | null>(null)

  // The routine on screen: the "before" of the next recorded change (F018).
  const shownRef = useRef<DailyRoutine | null>(null)
  const [savingCount, setSavingCount] = useState(0)
  // F030: raised each time a plan is shown, so views of linked data can reload.
  const [revision, setRevision] = useState(0)
  const historyKey = userId ? undoKey(userId, 'daily', date) : null

  // A response for a date the user has left must not overwrite the date now shown.
  const dateRef = useRef(date)
  dateRef.current = date

  const show = (next: DailyRoutine) => {
    shownRef.current = next
    setRoutine(next)
    setRevision((count) => count + 1)
  }

  /** Reloads the plan. With `record`, the difference to what was shown becomes an undo step. */
  const refresh = async (record?: { label?: string }) => {
    if (!userId) {
      return
    }
    try {
      const next = await fetchDailyRoutine(userId, date)
      if (date !== dateRef.current) return
      if (record && shownRef.current?.date === next.date) {
        recordUndoStep(historyKey, shownRef.current, next, record.label)
      }
      show(next)
      setLoadError(null)
    } catch (error) {
      if (date !== dateRef.current) return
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

  const completedOf = (id: string | undefined) => shownRef.current?.tasks?.find((current) => current.id === id)?.completed ?? null
  // The update endpoint always applies categoryId (null clears it), so a payload without one keeps the stored value.
  const categoryOf = (task: BoardTask) =>
    'categoryId' in task ? (task.categoryId ?? null) : (shownRef.current?.tasks?.find((current) => current.id === task.id)?.categoryId ?? null)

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
        return createDailyTasks(routineId as string, [{ ...task, completed: null }])
      }
      return updateDailyTasks([{ ...task, completed: completedOf(task.id), categoryId: categoryOf(task) }])
    })

  const persistTasks = (updatedTasks: BoardTask | BoardTask[]) => {
    const tasks = Array.isArray(updatedTasks) ? updatedTasks : [updatedTasks]
    // Preserve existing completed status for each task
    return change(() => updateDailyTasks(tasks.map((task) => ({ ...task, completed: completedOf(task.id), categoryId: categoryOf(task) }))))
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
            categoryId: categoryOf(task),
            completed: nextCompleted({ ...task, completed: task.completed ?? null }, date, new Date()),
          },
        ]),
      { notify: false },
    )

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

  // F028: create a future day from the default routine; the day is new, so there is nothing to undo.
  const planDay = async () => {
    setIsPlanning(true)
    setPlanFailure(null)
    try {
      const ensured = await ensureDailyRoutine(userId as string, date)
      if (date !== dateRef.current) return
      show(ensured)
    } catch (error) {
      if (date !== dateRef.current) return
      console.error('Failed to plan the day:', error)
      setPlanFailure(date)
    } finally {
      setIsPlanning(false)
    }
  }

  // F022: a Buddy reply that changed this day is one undo step (F018). The reflection reloads itself.
  useBuddyChanges((changes) => {
    if (hasDay(changes, date)) void refresh({ label: BUDDY_CHANGES_LABEL })
  })

  const history = useUndoRedo(historyKey, {
    apply: (changes) => applyDailyTaskChanges(userId as string, date, changes),
    reload: () => refresh(),
    blocked: savingCount > 0,
    userId,
  })

  // Boards get the shown value; saves read the stored one (completedOf).
  const now = new Date()
  const shownRoutine = routine && { ...routine, tasks: routine.tasks.map((task) => ({ ...task, completed: shownDone(task, date, now) })) }

  return { routine: shownRoutine, loadError, isResetting, resetFailure, planDay, isPlanning, planFailure, refresh, history, change, revision, submitTask, persistTasks, deleteTask, toggleComplete, resetDay }
}
