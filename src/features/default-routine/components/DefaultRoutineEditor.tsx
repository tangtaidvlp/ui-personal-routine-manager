import { useState, type ReactNode } from 'react'
import EditingBoard from '../../board/components/EditingBoard.tsx'
import RadialBoard from '../../radial-view/components/RadialBoard.tsx'
import type { BoardView } from '../../../lib/devicePreference.ts'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import TaskEditModal, { type TaskFormValue } from '../../board/components/TaskEditModal.tsx'
import { useTaskCategories } from '../../task-category/hooks/useTaskCategories.ts'
import { useBuddyPage } from '../../buddy-chat/utils/buddyPageStore.ts'
import UndoNotices from '../../undo/components/UndoNotices.tsx'
import UndoRedoButtons from '../../undo/components/UndoRedoButtons.tsx'
import { useUndoShortcuts } from '../../undo/hooks/useUndoShortcuts.ts'
import FabButton from '../../../components/FabButton.tsx'
import { SCHEDULE_TABS, useDefaultRoutines, type DefaultRoutinesState } from '../hooks/useDefaultRoutines.ts'
import type { RoutineTask } from '../types/routine.ts'
import type { ScheduleTab } from '../utils/routineTypeForTab.ts'

const MINUTES_PER_DAY = 1440

const TAB_LABEL: Record<ScheduleTab, string> = { weekday: 'Weekday', weekend: 'Weekend' }

const BOARD_TITLE: Record<ScheduleTab, string> = {
  weekday: 'Weekday Routine',
  weekend: 'Weekend Routine',
}

const BOARD_SUBTITLE: Record<ScheduleTab, string> = {
  weekday: 'Every new weekday starts as a copy of this',
  weekend: 'Every new weekend day starts as a copy of this',
}

const formatTimeOfDay = (minutes: number) => {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0')
  const m = Math.floor(minutes % 60).toString().padStart(2, '0')
  return `${h}:${m}`
}

function nextDefaultDraftTask(): RoutineTask {
  const now = new Date()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const rounded = Math.min(Math.ceil(nowMinutes / 30) * 30, MINUTES_PER_DAY - 30)
  return { name: '', startTime: formatTimeOfDay(rounded), durationMinutes: 30 }
}

type DefaultRoutineEditorProps = {
  userId: string | undefined
  /** Root element class (page layout); the root also carries `data-mobile-view`. */
  className: string
  /** Header row; receives the Weekday/Weekend switch to place where the page wants it. */
  renderHeader: (switcher: ReactNode) => ReactNode
  /** Extra banners under the routine error (onboarding: the "complete onboarding" error). */
  banner?: ReactNode
  /** Right-hand panel (onboarding: the Buddy chat). Omitted on the Default Routine page, where Buddy is the shell panel. */
  renderAside?: (routines: DefaultRoutinesState) => ReactNode
  /** Extra floating buttons next to the add-task FAB (onboarding: open chat on mobile). */
  extraFabs?: ReactNode
  /** Board/chat swap on narrow screens (onboarding only). */
  mobileView?: 'board' | 'chat'
  /** F016: 'radial' shows the 24-hour circle instead of the timeline. Onboarding never passes it. */
  view?: BoardView
  /** Anything else rendered inside the page root (footers, tour, slides). */
  children?: ReactNode
}

/**
 * Weekday/Weekend default routine editor: switch, error banner, board, add-task and task modal
 * (contracts/ui-shell.md "DefaultRoutineEditor"). Keeps the walkthrough targets
 * `schedule-switch`, `routine-board` and `add-task`.
 */
function DefaultRoutineEditor({
  userId,
  className,
  renderHeader,
  banner,
  renderAside,
  extraFabs,
  mobileView = 'board',
  view = 'vertical',
  children,
}: DefaultRoutineEditorProps) {
  const routines = useDefaultRoutines(userId)
  const { categories: loadedCategories, status: categoryStatus, reload: reloadCategories } = useTaskCategories(userId)
  // Only a loaded list is passed on: otherwise the dialog would offer just "No category" and a save would clear it.
  const categories = categoryStatus === 'ready' ? loadedCategories : undefined
  const {
    scheduleMode,
    setScheduleMode,
    activeRoutine,
    isActiveLoaded,
    routineError,
    refreshAll,
    handleSaveError,
    handleDeleteTask,
    submitTask,
    persistTaskChange,
    copyWeekdayToWeekend,
    history,
    taskModalState,
    openCreateTaskModal,
    openEditTaskModal,
    closeTaskModal,
  } = routines

  // F022: Buddy is told which routine is on screen (`OTHER` until it has loaded).
  useBuddyPage(activeRoutine?.id ? { kind: 'DEFAULT_ROUTINE', routineId: activeRoutine.id } : { kind: 'OTHER' })

  // F012: Copy Weekday to Weekend, after a confirm.
  const [copyConfirmOpen, setCopyConfirmOpen] = useState(false)
  const [isCopying, setIsCopying] = useState(false)
  // F019: Push mode lives here so it stays on when switching Timeline and Circle.
  const [pushMode, setPushMode] = useState(false)

  const handleConfirmCopy = async () => {
    if (!userId) return
    setIsCopying(true)
    try {
      await copyWeekdayToWeekend()
    } catch (error) {
      handleSaveError(error)
    } finally {
      setIsCopying(false)
      setCopyConfirmOpen(false)
    }
  }

  useUndoShortcuts(history, true)

  const Board = view === 'radial' ? RadialBoard : EditingBoard
  const canAddTask = Boolean(activeRoutine?.id)
  const isEmpty = isActiveLoaded && (activeRoutine?.tasks?.length ?? 0) === 0

  const switcher = (
    <div className="ui-segmented" role="tablist" aria-label="Schedule type" data-tour="schedule-switch">
      {SCHEDULE_TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          aria-selected={scheduleMode === tab}
          className={`ui-segmented-btn ${scheduleMode === tab ? 'active' : ''}`}
          onClick={() => setScheduleMode(tab)}
        >
          {TAB_LABEL[tab]}
        </button>
      ))}
    </div>
  )

  return (
    <div className={className} data-mobile-view={mobileView} data-board-view={view}>
      {renderHeader(switcher)}

      {routineError && (
        <div className="ob-banner-wrap">
          <div className="alert alert-error ob-routine-error" role="alert">
            <span>{routineError}</span>
            <button type="button" className="ob-routine-retry" onClick={refreshAll}>
              Retry
            </button>
          </div>
        </div>
      )}

      {banner}

      <main className="ob-main">
        <section className="ob-canvas-card" data-tour="routine-board">
          <div className="ob-card-header">
            <div>
              <h2>{BOARD_TITLE[scheduleMode]}</h2>
              <p className="ob-card-subtitle">
                {BOARD_SUBTITLE[scheduleMode]} · {view === 'radial' ? 'click to edit · drag to move' : 'drag to move'}
              </p>
            </div>
            <button
              type="button"
              className="ui-btn ui-btn-primary ob-add-task-btn"
              data-tour="add-task"
              onClick={() => openCreateTaskModal(nextDefaultDraftTask())}
              disabled={!canAddTask}
            >
              + Add task
            </button>
          </div>

          {isEmpty ? <p className="ob-board-empty">No tasks yet – add one with + Add task</p> : null}

          <Board
            label={BOARD_TITLE[scheduleMode]}
            routine={activeRoutine}
            categories={categories}
            liveClock={false}
            pushMode={pushMode}
            onTogglePushMode={() => setPushMode(!pushMode)}
            onRequestCreateTask={openCreateTaskModal}
            onRequestEditTask={openEditTaskModal}
            onPersistTaskChange={persistTaskChange}
            onRequestDeleteTask={handleDeleteTask}
            toolbarStart={<UndoRedoButtons controls={history} />}
            toolbarMenuActions={
              <button
                type="button"
                className="ui-btn ui-btn-ghost"
                onClick={() => setCopyConfirmOpen(true)}
                disabled={!userId || isCopying}
              >
                Copy Weekday to Weekend
              </button>
            }
          />
        </section>

        {renderAside?.(routines)}
      </main>

      <div className="ob-fab-group">
        <FabButton onClick={() => openCreateTaskModal(nextDefaultDraftTask())} disabled={!canAddTask} tourId="add-task" />
        {extraFabs}
      </div>

      <TaskEditModal
        isOpen={Boolean(taskModalState)}
        mode={taskModalState?.mode ?? 'create'}
        draftTask={(taskModalState?.draft as TaskFormValue | undefined) ?? null}
        categories={categories}
        categoriesError={categoryStatus === 'error'}
        onRetryCategories={reloadCategories}
        onSubmitTask={(mode, task) => submitTask(mode, task as RoutineTask)}
        onClose={closeTaskModal}
        // submitTask already reloaded the routine.
        onSaved={() => {}}
        onDeleteTask={handleDeleteTask}
      />

      <ConfirmDialog
        isOpen={copyConfirmOpen}
        message="Replace all Weekend tasks with a copy of your Weekday routine?"
        confirmLabel="Copy"
        loadingLabel="Copying..."
        isLoading={isCopying}
        onConfirm={handleConfirmCopy}
        onCancel={() => setCopyConfirmOpen(false)}
      />

      <UndoNotices controls={history} />

      {children}
    </div>
  )
}

export default DefaultRoutineEditor
