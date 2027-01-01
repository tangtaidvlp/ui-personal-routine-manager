import { MOBILE_QUERY } from '../../../components/layout/useSidebar.ts'
import { useElementSize } from '../../../hooks/useElementSize.ts'
import { useMediaQuery } from '../../../hooks/useMediaQuery.ts'
import { useBoardClock } from '../../board/hooks/useBoardClock.ts'
import { useTaskDrag } from '../../board/hooks/useTaskDrag.ts'
import { parseTime } from '../../board/utils/dragSession.ts'
import BoardNotice from '../../board/components/BoardNotice.tsx'
import BoardToolbar from '../../board/components/BoardToolbar.tsx'
import type { BoardProps, BoardTask } from '../../board/types/board.ts'
import DayCategoryBar from '../../board/components/DayCategoryBar.tsx'
import RadialDayChart from './RadialDayChart.tsx'
import styles from './RadialBoard.module.css'

/**
 * Drop-in for EditingBoard that shows the day as a 24-hour circle (specs/F016). Click a task to edit it, drag its arc to move it.
 * The drag follows the Timeline's rules (Push mode, Overlay, 3-task limit) through the shared `useTaskDrag` (F019); there is no resize.
 * Both boards take `BoardProps`; the props a circle has no use for (create/delete/toggle…) are declared there and ignored here.
 */
function RadialBoard<T extends BoardTask>({
  routine,
  categories,
  label = '24-hour circle',
  onRequestEditTask,
  showCompletion = true,
  liveClock = true,
  showToolbar = true,
  clock: sharedClock,
  toolbarStart = null,
  toolbarActions = null,
  toolbarMenuActions = null,
  history,
  onAddTask,
  onResetDay,
  resetDisabled = false,
  pushMode: sharedPushMode,
  onTogglePushMode,
  onPersistTaskChange,
  beside = null,
}: BoardProps<T>) {
  const isPhone = useMediaQuery(MOBILE_QUERY)
  const [bodyRef, bodySize] = useElementSize<HTMLDivElement>()
  const ownClock = useBoardClock(liveClock && !sharedClock)
  const clock = liveClock ? (sharedClock ?? ownClock) : null
  const tasks = routine?.tasks ?? []
  const session = useTaskDrag({ tasks, pushMode: sharedPushMode, onTogglePushMode, onPersistTaskChange })

  // The chart reports where the pointer put the task; the session works out the rest.
  const changeFor = (task: T, liveStart: number) => ({
    mode: 'move' as const,
    taskId: task.id,
    originalStart: parseTime(task.startTime),
    originalDuration: task.durationMinutes,
    liveStart,
    liveDuration: task.durationMinutes,
  })

  const toolbar = showToolbar ? (
    <BoardToolbar
      showZoom={false}
      pushMode={session.pushMode}
      onTogglePushMode={session.togglePushMode}
      onResetDay={onResetDay}
      resetDisabled={resetDisabled}
      start={toolbarStart}
      actions={toolbarActions}
      history={history}
      onAddTask={onAddTask}
      menuActions={toolbarMenuActions}
    />
  ) : null

  const overview = <DayCategoryBar tasks={tasks} categories={categories} />

  // The overview is a sibling above the board (every parent stacks the board in a column); on phones it scrolls with the clock.
  return (
    <>
      {!isPhone && overview}
      <section className={`ob-timeline-board ${styles.board}`} aria-label={label} aria-busy={session.pending}>
        {!isPhone && toolbar}
        <div className={styles.split}>
          {beside}
          <div className={styles.body} ref={bodyRef} data-radial-scroll>
            {isPhone && overview}
            <RadialDayChart
              tasks={tasks}
              categories={categories}
              currentTime={clock?.currentTime}
              label={label}
              onTaskClick={onRequestEditTask}
              positionOf={session.positionOf}
              onDragMove={onPersistTaskChange ? (task, minutes) => session.move(changeFor(task, minutes)) : undefined}
              onDrop={onPersistTaskChange ? (task, minutes) => void session.drop(changeFor(task, minutes)) : undefined}
              onDragCancel={session.cancel}
              dragDisabled={session.pending}
              blockedId={session.blocked ? session.drag?.taskId : undefined}
              showCompletion={showCompletion}
              width={bodySize.width}
              height={bodySize.height}
            />
          </div>
        </div>
        {isPhone && toolbar}
        <BoardNotice message={session.notice} tone="error" onDismiss={session.dismissNotice} />
      </section>
    </>
  )
}

export default RadialBoard
