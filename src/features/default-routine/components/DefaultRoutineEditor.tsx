import { useState, type ReactNode } from 'react'
import EditingBoard from '../../board/components/EditingBoard.tsx'
import RadialBoard from '../../radial-view/components/RadialBoard.tsx'
import type { BoardView } from '../../../lib/devicePreference.ts'
import TaskEditModal, { type TaskFormValue } from '../../board/components/TaskEditModal.tsx'
import { useTaskCategories } from '../../task-category/hooks/useTaskCategories.ts'
import { useBuddyPage } from '../../buddy-chat/utils/buddyPageStore.ts'
import UndoNotices from '../../undo/components/UndoNotices.tsx'
import { useUndoShortcuts } from '../../undo/hooks/useUndoShortcuts.ts'
import { useDefaultRoutine } from '../hooks/useDefaultRoutine.ts'
import type { RoutineTask } from '../types/routine.ts'
import { nextDefaultDraftTask } from '../../board/utils/draftTask.ts'
import styles from './DefaultRoutineEditor.module.css'

type DefaultRoutineEditorProps = {
  userId: string | undefined
  /** Root element class (page layout); the root also carries `data-mobile-view`. */
  className: string
  header: ReactNode
  /** Extra banners under the routine error (onboarding: the "complete onboarding" error). */
  banner?: ReactNode
  /** Right-hand panel (onboarding: the Buddy chat). Omitted on the Default Routine page, where Buddy is the shell panel. */
  aside?: ReactNode
  /** Board/chat swap on narrow screens (onboarding only). */
  mobileView?: 'board' | 'chat'
  /** F016: 'radial' shows the 24-hour circle instead of the timeline. Onboarding never passes it. */
  view?: BoardView
  /** In place of the line above the usage bar (onboarding: the card's title and "Let's go"). */
  cardHeader?: ReactNode
  /** Onboarding's setup steps: the board out of reach, or only its tools row. */
  isBoardInert?: boolean
  isToolbarDimmed?: boolean
  /** Left end of the board's tools row. */
  toolbarStart?: ReactNode
  /** Anything else rendered inside the page root (onboarding's dark layer). */
  children?: ReactNode
}

/** Daily routine editor: error banner, board and task modal (contracts/ui-shell.md "DefaultRoutineEditor"). */
function DefaultRoutineEditor({
  userId,
  className,
  header,
  banner,
  aside,
  mobileView = 'board',
  view = 'vertical',
  toolbarStart,
  cardHeader,
  isBoardInert = false,
  isToolbarDimmed = false,
  children,
}: DefaultRoutineEditorProps) {
  const {
    routine,
    routineError,
    refreshRoutine,
    handleDeleteTask,
    submitTask,
    persistTaskChange,
    history,
    taskModalState,
    openCreateTaskModal,
    openEditTaskModal,
    closeTaskModal,
  } = useDefaultRoutine(userId)
  const { categories: loadedCategories, status: categoryStatus, reload: reloadCategories } = useTaskCategories(userId)
  // Only a loaded list is passed on: otherwise the dialog would offer just "No category" and a save would clear it.
  const categories = categoryStatus === 'ready' ? loadedCategories : undefined
  // F022: Buddy is told which routine is on screen (`OTHER` until it has loaded).
  useBuddyPage(routine?.id ? { kind: 'DEFAULT_ROUTINE', routineId: routine.id } : { kind: 'OTHER' })

  // F019: Push mode lives here so it stays on when switching Timeline and Circle.
  const [pushMode, setPushMode] = useState(false)

  useUndoShortcuts(history, true)

  const Board = view === 'radial' ? RadialBoard : EditingBoard
  const canAddTask = Boolean(routine?.id)
  // A loaded routine only: a failed load shows the error, not an empty state.
  const isEmpty = canAddTask && (routine?.tasks?.length ?? 0) === 0

  return (
    <div className={className} data-mobile-view={mobileView} data-board-view={view}>
      {header}

      {routineError && (
        <div className="ob-banner-wrap">
          <div className={`alert alert-error ${styles.error}`} role="alert">
            <span>{routineError}</span>
            <button type="button" className={styles.retry} onClick={() => void refreshRoutine()}>
              Retry
            </button>
          </div>
        </div>
      )}

      {banner}

      <main className="ob-main">
        <section className="ob-canvas-card" inert={isBoardInert}>
          {cardHeader ?? (
            <p className={styles.note}>
              Every new day starts as a copy of this
              {/* The timeline shows the "Add your first task" card instead. */}
              {isEmpty && view === 'radial' ? ' · No tasks yet – tap an empty time, or use the … menu' : null}
            </p>
          )}

          <Board
            label="Daily routine"
            routine={routine}
            categories={categories}
            liveClock={false}
            showCompletion={false}
            firstTaskCard={isEmpty}
            isToolbarDimmed={isToolbarDimmed}
            pushMode={pushMode}
            onTogglePushMode={() => setPushMode(!pushMode)}
            onRequestCreateTask={openCreateTaskModal}
            onRequestEditTask={openEditTaskModal}
            onPersistTaskChange={persistTaskChange}
            toolbarStart={toolbarStart}
            history={history}
            onAddTask={canAddTask ? () => openCreateTaskModal(nextDefaultDraftTask()) : undefined}
          />
        </section>

        {aside}
      </main>

      <TaskEditModal
        isOpen={Boolean(taskModalState)}
        mode={taskModalState?.mode ?? 'create'}
        draftTask={(taskModalState?.draft as TaskFormValue | undefined) ?? null}
        tasks={routine?.tasks}
        categories={categories}
        categoriesError={categoryStatus === 'error'}
        onRetryCategories={reloadCategories}
        onSubmitTask={(mode, task) => submitTask(mode, task as RoutineTask)}
        onClose={closeTaskModal}
        // submitTask already reloaded the routine.
        onSaved={() => {}}
        onDeleteTask={handleDeleteTask}
      />

      <UndoNotices controls={history} />

      {children}
    </div>
  )
}

export default DefaultRoutineEditor
