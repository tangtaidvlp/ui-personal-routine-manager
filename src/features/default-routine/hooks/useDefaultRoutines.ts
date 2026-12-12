import { useCallback, useEffect, useRef, useState } from 'react'
import { routineTypesIn, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { recordAppEvent } from '../../app-events/api/appEvents.ts'
import { BUDDY_CHANGES_LABEL } from '../../undo/types/undo.ts'
import { recordUndoStep, useUndoRedo } from '../../undo/hooks/useUndoRedo.ts'
import { undoKey } from '../../undo/utils/undoHistory.ts'
import { copyWeekdayToWeekend as requestCopyWeekdayToWeekend, fetchDefaultRoutine } from '../api/defaultRoutine.ts'
import { applyDefaultTaskChanges, createDefaultTasks, deleteDefaultTasks, updateDefaultTasks } from '../api/defaultRoutineTasks.ts'
import type { DefaultRoutine, RoutineTask } from '../types/routine.ts'
import { routineTypeForTab, type ScheduleTab } from '../utils/routineTypeForTab.ts'

export const SCHEDULE_TABS: readonly ScheduleTab[] = ['weekday', 'weekend']

export const LOAD_ERROR = "Couldn't load your routine."
// The board only ever shows what the server returned, so a failed save never looks saved.
export const SAVE_ERROR = "Couldn't save that change."

export type TaskModalState = { mode: 'create' | 'edit'; draft: RoutineTask } | null

type Routines = Record<ScheduleTab, DefaultRoutine | null>

type RecordOptions = { label?: string }

const historyKeyFor = (userId: string | undefined, tab: ScheduleTab) => (userId ? undoKey(userId, 'default', tab) : null)

/**
 * Weekday + Weekend default routines with load/save error handling (extracted from the
 * onboarding page for reuse on the Default Routine page — specs/.done.F002-ui-refactoring R6).
 * Weekday and Weekend are separate default routines (specs/.done.002-onboarding-instruction, decision D2).
 */
export function useDefaultRoutines(userId: string | undefined) {
  const [scheduleMode, setScheduleMode] = useState<ScheduleTab>('weekday')
  const [routines, setRoutines] = useState<Routines>({ weekday: null, weekend: null })
  const [routineError, setRoutineError] = useState<string | null>(null)
  const [taskModalState, setTaskModalState] = useState<TaskModalState>(null)
  const [loadedTabs, setLoadedTabs] = useState<Record<ScheduleTab, boolean>>({ weekday: false, weekend: false })

  const scheduleModeRef = useRef(scheduleMode)
  scheduleModeRef.current = scheduleMode

  // The routines on screen: the "before" of the next recorded change (F018).
  const shownRef = useRef<Routines>({ weekday: null, weekend: null })
  const [savingCount, setSavingCount] = useState(0)

  const activeRoutine = routines[scheduleMode]

  // On failure the last loaded routine stays on screen; it is never replaced by an empty one (FR-011, spec 002).
  const refreshRoutine = useCallback(
    async (
      tab: ScheduleTab = scheduleModeRef.current,
      { keepError = false, record }: { keepError?: boolean; record?: RecordOptions } = {},
    ) => {
      if (!userId) return
      try {
        const routine = await fetchDefaultRoutine(userId, routineTypeForTab(tab))
        if (record) recordUndoStep(historyKeyFor(userId, tab), shownRef.current[tab], routine, record.label)
        shownRef.current = { ...shownRef.current, [tab]: routine }
        setRoutines((current) => ({ ...current, [tab]: routine }))
        setLoadedTabs((current) => ({ ...current, [tab]: true }))
        if (!keepError) setRoutineError(null)
      } catch (error) {
        console.error(`Failed to fetch ${tab} routine:`, error)
        // Keep a save error visible: it is the more important message.
        setRoutineError((current) => (current === SAVE_ERROR ? current : LOAD_ERROR))
      }
    },
    [userId],
  )

  const refreshAll = useCallback(() => {
    SCHEDULE_TABS.forEach((tab) => void refreshRoutine(tab))
  }, [refreshRoutine])

  const handleSaveError = useCallback(
    (error: unknown) => {
      console.error('Failed to save routine change:', error)
      setRoutineError(SAVE_ERROR)
      // Reload so the board shows what the server really has, but keep the message visible.
      void refreshRoutine(scheduleModeRef.current, { keepError: true })
    },
    [refreshRoutine],
  )

  /** Every routine change: runs the action, then a recorded reload. Blocks undo/redo meanwhile. */
  const change = async <T>(tab: ScheduleTab, action: () => Promise<T>, { label }: RecordOptions = {}): Promise<T> => {
    setSavingCount((count) => count + 1)
    try {
      const result = await action()
      await refreshRoutine(tab, { record: { label } })
      return result
    } finally {
      setSavingCount((count) => count - 1)
    }
  }

  const handleDeleteTask = async (task: { id?: string } | null | undefined) => {
    if (!task?.id) return
    const taskId = task.id
    try {
      await change(scheduleModeRef.current, () => deleteDefaultTasks([taskId]))
    } catch (error) {
      handleSaveError(error)
    }
  }

  // The update endpoint always applies categoryId (null clears it), so a payload without one keeps the stored value.
  const withCategory = (task: RoutineTask): RoutineTask => {
    if ('categoryId' in task) return { ...task, categoryId: task.categoryId ?? null }
    const stored = shownRef.current[scheduleModeRef.current]?.tasks.find((current) => current.id === task.id)
    return { ...task, categoryId: stored?.categoryId ?? null }
  }

  const submitTask = (mode: 'create' | 'edit', task: RoutineTask) => {
    const tab = scheduleModeRef.current
    return change(tab, () =>
      mode === 'create' ? createDefaultTasks(shownRef.current[tab]?.id ?? '', [task]) : updateDefaultTasks([withCategory(task)]),
    ).then((result) => {
      if (userId) recordAppEvent(userId, 'ROUTINE_EDITED')
      return result
    })
  }

  const persistTaskChange = (tasks: RoutineTask | RoutineTask[]) =>
    change(scheduleModeRef.current, () => updateDefaultTasks((Array.isArray(tasks) ? tasks : [tasks]).map(withCategory))).then((result) => {
      if (userId) recordAppEvent(userId, 'ROUTINE_EDITED')
      return result
    })

  // F022: a Buddy reply that changed a routine reloads that tab as one undo step (F018).
  useBuddyChanges((changes) => {
    for (const type of routineTypesIn(changes)) {
      const tab = SCHEDULE_TABS.find((candidate) => routineTypeForTab(candidate) === type)
      if (tab) void refreshRoutine(tab, { record: { label: BUDDY_CHANGES_LABEL } })
    }
  })

  const copyWeekdayToWeekend = () =>
    change('weekend', () => requestCopyWeekdayToWeekend(userId as string), { label: 'Copy Weekday to Weekend' })

  const history = useUndoRedo(historyKeyFor(userId, scheduleMode), {
    apply: (changes) => applyDefaultTaskChanges(userId as string, routineTypeForTab(scheduleMode), changes),
    reload: () => refreshRoutine(scheduleMode),
    blocked: savingCount > 0,
    userId,
  })

  // Load both routines once per user.
  useEffect(() => {
    refreshAll()
  }, [refreshAll])

  return {
    scheduleMode,
    setScheduleMode,
    routines,
    activeRoutine,
    isActiveLoaded: loadedTabs[scheduleMode],
    routineError,
    refreshRoutine,
    refreshAll,
    handleSaveError,
    handleDeleteTask,
    submitTask,
    persistTaskChange,
    copyWeekdayToWeekend,
    history,
    taskModalState,
    // Pre-select the routine's next round-robin colour (specs/F005 FR-004); the server assigns it if kept.
    openCreateTaskModal: (draft: RoutineTask) =>
      setTaskModalState({ mode: 'create', draft: { ...draft, color: draft.color ?? activeRoutine?.nextColor } }),
    openEditTaskModal: (task: RoutineTask) => setTaskModalState({ mode: 'edit', draft: task }),
    closeTaskModal: () => setTaskModalState(null),
  }
}

export type DefaultRoutinesState = ReturnType<typeof useDefaultRoutines>
