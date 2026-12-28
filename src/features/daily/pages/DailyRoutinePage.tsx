import { useState, type ComponentType } from 'react'
import EditingBoard from '../../board/components/EditingBoard.tsx'
import RadialBoard from '../../radial-view/components/RadialBoard.tsx'
import BoardViewSwitch from '../../radial-view/components/BoardViewSwitch.tsx'
import { useDevicePreference } from '../../../hooks/useDevicePreference.ts'
import { BOARD_VIEW_KEY, BOARD_VIEWS, TODO_PANEL_KEY, TODO_PANEL_STATES } from '../../../lib/devicePreference.ts'
import { useTaskCategories } from '../../task-category/hooks/useTaskCategories.ts'
import TodoPanel from '../../todo/components/TodoPanel.tsx'
import { ChecklistIcon } from '../../../components/icons/index.ts'
import TaskEditModal from '../../board/components/TaskEditModal.tsx'
import FabButton from '../../../components/FabButton.tsx'
import { useBuddyPage } from '../../buddy-chat/utils/buddyPageStore.ts'
import PageHeader from '../../../components/layout/PageHeader.tsx'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import { routineTypeForDate, routineTypeLabel } from '../../../utils/routineTypeForDate.ts'
import ReflectionSummaryStrip from '../../reflection/components/ReflectionSummaryStrip.tsx'
import ReflectionNote from '../../reflection/components/ReflectionNote.tsx'
import ReflectionToggle from '../../reflection/components/ReflectionToggle.tsx'
import ReflectionTaskPopup from '../../reflection/components/ReflectionTaskPopup.tsx'
import CompareBoards from '../../reflection/components/CompareBoards.jsx'
import { itemForActualTask } from '../../reflection/utils/comparisonLookup.ts'
import { useMediaQuery } from '../../../hooks/useMediaQuery.ts'
import { FUTURE_REFLECTION_HINT } from '../../reflection/utils/reflectionAvailability.ts'
import { useReflectionMode } from '../../reflection/hooks/useReflectionMode.ts'
import { useAppConfig } from '../../app-config/hooks/useAppConfig.ts'
import { useSelectedDate } from '../hooks/useSelectedDate.ts'
import UndoNotices from '../../undo/components/UndoNotices.tsx'
import UndoRedoButtons from '../../undo/components/UndoRedoButtons.tsx'
import { useUndoShortcuts } from '../../undo/hooks/useUndoShortcuts.ts'
import { useDailyPlan } from '../hooks/useDailyPlan.ts'
import PlanAheadPrompt from '../components/PlanAheadPrompt.tsx'
import DateNav from '../components/DateNav.tsx'
import { daysBetween, nextDefaultDraftTask, parseDateInputValue } from '../utils/dateInput.ts'
import type { BoardProps, BoardTask, DropDraft, TaskDraft } from '../../board/types/board.ts'

const noop = () => {}
const TODO_PANEL_ID = 'today-todo-panel'

// F007 FR-012: Plan and Reality side by side from this width; one board below it.
const COMPARE_MEDIA_QUERY = '(min-width: 1280px)'

// Every task action names its board, because side by side both are editable at once (research R14).
type Target = 'plan' | 'reality'
type TaskModalState = { mode: 'create' | 'edit'; draft: TaskDraft | BoardTask; target: Target }

function DailyRoutinePage() {
  const userId = useShellContext().user?.id as string // pages render only for a signed-in user
  const { selectedDate, isToday, isPast, isFuture, todayValue, setDate, shift, goToday } = useSelectedDate()
  const { reflectionEnabled, aheadPlanDays } = useAppConfig() // F024: Reflection can be switched off app-wide
  const reflection = useReflectionMode(userId, selectedDate, isFuture, reflectionEnabled)
  const { inReflection, reflectionReady } = reflection
  useBuddyPage(inReflection ? { kind: 'REFLECTION', date: selectedDate } : { kind: 'TODAY', date: selectedDate })
  const reflectionView = reflection.reflection
  // A plan change while reflecting also refreshes the comparison.
  const { categories: loadedCategories, status: categoryStatus, reload: reloadCategories } = useTaskCategories(userId)
  // Only a loaded list is passed on: otherwise the dialog would offer just "No category" and a save would clear it.
  const categories = categoryStatus === 'ready' ? loadedCategories : undefined
  const plan = useDailyPlan(userId, selectedDate, { onChanged: reflection.refresh })
  useUndoShortcuts(plan.history, !inReflection)
  const actionsFor = (target: Target) => (target === 'reality' ? reflection : plan)

  const [taskModalState, setTaskModalState] = useState<TaskModalState | null>(null)
  // F016: Timeline or Circle, remembered on this device.
  const [boardView, setBoardView] = useDevicePreference(BOARD_VIEW_KEY, BOARD_VIEWS, 'vertical')
  // F019: Push mode lives here so it stays on when switching Timeline and Circle.
  const [pushMode, setPushMode] = useState(false)
  // Narrow screens: the reality task whose plan-vs-reality pop-up is open (FR-012a).
  const [popupTaskId, setPopupTaskId] = useState<string | null>(null)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [todoPanelState, setTodoPanelState] = useDevicePreference(TODO_PANEL_KEY, TODO_PANEL_STATES, 'closed')
  // F030: the to-do being dragged from the panel.
  const [dropDraft, setDropDraft] = useState<DropDraft | null>(null)
  const isWide = useMediaQuery(COMPARE_MEDIA_QUERY)

  const openCreateTaskModal = (target: Target, draft: TaskDraft) => setTaskModalState({ mode: 'create', draft, target })
  const openEditTaskModal = (target: Target, task: BoardTask) => setTaskModalState({ mode: 'edit', draft: task, target })

  const toggleReflection = () => {
    setPopupTaskId(null)
    reflection.toggle()
  }

  const handleConfirmReset = async () => {
    await plan.resetDay()
    setResetConfirmOpen(false)
  }
  const openResetConfirm = () => setResetConfirmOpen(true)

  const layout = reflectionReady && isWide ? 'compare' : 'single'
  const realityRoutine = reflectionReady && reflectionView
    ? { id: reflectionView.id ?? undefined, date: selectedDate, tasks: reflectionView.tasks as BoardTask[], // a reflection description may be null; boards read it as optional text
       nextColor: reflectionView.nextColor }
    : null

  const boardHandlers = (target: Target) => {
    const actions = actionsFor(target)
    return {
      onRequestCreateTask: (draft: TaskDraft) => openCreateTaskModal(target, draft),
      onRequestEditTask: (task: BoardTask) => openEditTaskModal(target, task),
      onPersistTaskChange: (tasks: BoardTask[]) => actions.persistTasks(tasks),
      onRequestDeleteTask: (task: BoardTask) => actions.deleteTask(task),
      ...(target === 'plan' ? { onToggleComplete: plan.toggleComplete } : {}),
    }
  }
  const planHandlers = boardHandlers('plan')
  const realityHandlers = {
    ...boardHandlers('reality'),
    // Narrow screens: a tap first shows how the task compares to the plan (FR-012a).
    ...(isWide ? {} : { onRequestEditTask: (task: BoardTask) => setPopupTaskId(task.id ?? null) }),
  }
  // Both boards take the same props (F016).
  const Board: ComponentType<BoardProps> = boardView === 'radial' ? RadialBoard : EditingBoard
  const popupItem = inReflection && !isWide ? itemForActualTask(reflectionView, popupTaskId) : null
  const modalTarget = taskModalState?.target ?? 'plan'
  const modalActions = actionsFor(modalTarget)

  const reflectionToggle = reflectionEnabled
    ? <ReflectionToggle on={inReflection} disabled={isFuture} onToggle={toggleReflection} />
    : null
  const selectedDay = parseDateInputValue(selectedDate)
  const routineLabel = routineTypeLabel(routineTypeForDate(selectedDay))
  // F028: a future day without a plan shows a prompt instead of the board.
  const unplanned = isFuture && Boolean(plan.routine) && !plan.routine?.id && !plan.loadError
  const limitReached = aheadPlanDays !== null && daysBetween(todayValue, selectedDate) > aheadPlanDays
  // F030: scheduling is for a plan that exists, today or ahead.
  const canShowTodos = !inReflection && !isPast && !unplanned && Boolean(plan.routine)
  const showTodoPanel = canShowTodos && todoPanelState === 'open'
  const addTargetOnFab = reflectionReady ? 'reality' : 'plan'

  return (
    <div
      className="dr-page"
      data-reflection={inReflection ? 'on' : 'off'}
      data-layout={layout}
      data-board-view={boardView}
      data-todo-panel={showTodoPanel || undefined}
    >
      <PageHeader actions={<BoardViewSwitch value={boardView} onChange={setBoardView} />}>
        <p className="dr-breadcrumb">
          {isToday ? 'Today' : selectedDay.toLocaleDateString('en-GB', { weekday: 'long' })} · {routineLabel}
          {inReflection ? <span className="rf-badge">Reality</span> : null}
        </p>
        <DateNav date={selectedDate} isToday={isToday} onShift={shift} onPick={setDate} onToday={goToday}>
          {canShowTodos ? (
            <button
              type="button"
              className={showTodoPanel ? 'ui-btn is-active' : 'ui-btn'}
              title="To-dos"
              aria-label="To-dos"
              aria-expanded={showTodoPanel}
              aria-controls={showTodoPanel ? TODO_PANEL_ID : undefined}
              onClick={() => setTodoPanelState(showTodoPanel ? 'closed' : 'open')}
            >
              <ChecklistIcon size={16} />
              <span className="dr-todo-label">To-dos</span>
            </button>
          ) : null}
        </DateNav>
        {isFuture && reflection.reflectionOn ? <p className="rf-mode-hint">{FUTURE_REFLECTION_HINT}</p> : null}
      </PageHeader>

      <main className="dr-main">
        {showTodoPanel ? (
          <TodoPanel
            id={TODO_PANEL_ID}
            userId={userId}
            date={selectedDate}
            canDrag={boardView === 'vertical'}
            revision={plan.revision}
            change={plan.change}
            onDropDraftChange={setDropDraft}
          />
        ) : null}
        <section className="dr-canvas-card">
          {plan.resetFailure === selectedDate ? (
            <p className="rf-note-error" role="alert">Couldn't reset the day. Nothing was changed.</p>
          ) : null}
          {inReflection ? (
            <div className="rf-intro">
              {reflection.error ? <p className="rf-note-error" role="alert">{reflection.error}</p> : null}
              {reflectionReady && reflectionView ? (
                <>
                  <ReflectionSummaryStrip view={reflectionView} />
                  <ReflectionNote view={reflectionView} onRequestFeedback={reflection.requestFeedback} />
                </>
              ) : reflectionView ? (
                <p className="rf-start">
                  <span>No reflection for this day yet.</span>
                  <button type="button" className="ui-btn ui-btn-primary" onClick={reflection.start}>
                    Reflect on this day
                  </button>
                </p>
              ) : null}
            </div>
          ) : null}
          {unplanned ? (
            <PlanAheadPrompt
              limitReached={limitReached}
              aheadPlanDays={aheadPlanDays}
              isPlanning={plan.isPlanning}
              failed={plan.planFailure === selectedDate}
              onPlan={plan.planDay}
            />
          ) : layout === 'compare' ? (
            <CompareBoards
              planRoutine={plan.routine}
              realityRoutine={realityRoutine}
              planHandlers={planHandlers}
              realityHandlers={realityHandlers}
              onAddPlan={() => openCreateTaskModal('plan', nextDefaultDraftTask())}
              onAddReality={() => openCreateTaskModal('reality', nextDefaultDraftTask())}
              toolbarActions={reflectionToggle}
              onResetDay={openResetConfirm}
              resetDisabled={isPast}
              view={boardView}
            />
          ) : (
            <Board
              // The Reality board shows once the reflection exists. Until then (Reflection on, nothing
              // recorded yet) the plan is shown view-only, so reflection mode never edits the plan.
              routine={reflectionReady ? realityRoutine : plan.routine}
              categories={categories}
              dropDraft={showTodoPanel ? dropDraft : null}
              pushMode={pushMode}
              onTogglePushMode={() => setPushMode(!pushMode)}
              {...(reflectionReady ? realityHandlers : inReflection ? {} : planHandlers)}
              label={reflectionReady ? 'Reality' : 'Day plan'}
              showCompletion={!inReflection}
              // Reset day acts on the plan, so it isn't offered while the single board shows Reality.
              onResetDay={inReflection ? undefined : openResetConfirm}
              resetDisabled={isPast}
              toolbarStart={inReflection ? null : <UndoRedoButtons controls={plan.history} />}
              toolbarActions={
                <>
                  {reflectionToggle}
                  <button
                    type="button"
                    className="ui-btn ui-btn-primary dr-add-task-btn"
                    onClick={() => openCreateTaskModal(addTargetOnFab, nextDefaultDraftTask())}
                    disabled={inReflection && !reflectionReady}
                  >
                    + Add task
                  </button>
                </>
              }
            />
          )}
        </section>

      </main>

      {unplanned ? null : (
        <div className="ob-fab-group">
          <FabButton
            onClick={() => {
              if (inReflection && !reflectionReady) {
                return
              }
              openCreateTaskModal(addTargetOnFab, nextDefaultDraftTask())
            }}
          />
        </div>
      )}

      <TaskEditModal
        isOpen={Boolean(taskModalState)}
        mode={taskModalState?.mode ?? 'create'}
        draftTask={taskModalState?.draft ?? null}
        showOverlay={modalTarget !== 'reality'}
        categories={modalTarget === 'reality' ? undefined : categories}
        categoriesError={modalTarget !== 'reality' && categoryStatus === 'error'}
        onRetryCategories={reloadCategories}
        onSubmitTask={(mode, task) => modalActions.submitTask(mode, task)}
        onClose={() => setTaskModalState(null)}
        // The plan's submit already reloaded it (and the reflection); the reality's reloads the reflection.
        onSaved={modalTarget === 'reality' ? reflection.refresh : noop}
        onDeleteTask={(task) => modalActions.deleteTask(task)}
      />

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        message="Replace all tasks on this day with a fresh copy of your default routine? Your reflection stays as it is."
        confirmLabel="Reset day"
        loadingLabel="Resetting..."
        isLoading={plan.isResetting}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <UndoNotices controls={plan.history} />

      <ReflectionTaskPopup
        item={popupItem}
        onClose={() => setPopupTaskId(null)}
        onEdit={() => {
          const task = reflection.taskById(popupTaskId)
          setPopupTaskId(null)
          if (task) {
            openEditTaskModal('reality', task as BoardTask) // a null description reads as empty in the form
          }
        }}
      />

    </div>
  )
}

export default DailyRoutinePage
