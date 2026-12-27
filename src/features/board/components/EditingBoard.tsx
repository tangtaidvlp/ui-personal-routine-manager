
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent, type MouseEvent, type PointerEvent } from 'react'
import styles from './EditingBoard.module.css'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import { CheckIcon, ChecklistIcon } from '../../../components/icons/index.ts'
import { formatMinutesLeft, nowAndNext } from '../utils/nowAndNext.ts'
import {
  minutesForScrollTop,
  scrollTopForMinutes,
  SETUP_SCROLL_ANCHOR_MINUTES,
  SETUP_SCROLL_OFFSET_PX,
} from '../utils/boardScroll.ts'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import { useBoardZoom } from '../../settings/hooks/useUserSettings.ts'
import { getCurrentMinutes, useBoardClock } from '../hooks/useBoardClock.ts'
import { taskSegments } from '../utils/taskSegments.ts'
import { formatTime, parseTime } from '../utils/dragSession.ts'
import type { DragChange } from '../utils/dragPreview.ts'
import { useTaskDrag } from '../hooks/useTaskDrag.ts'
import { layoutLanes } from '../utils/taskLanes.ts'
import { dropStartMinutes } from '../utils/dropStart.ts'
import { mayCrossMidnight } from '../utils/overnight.ts'
import BoardNotice from './BoardNotice.tsx'
import BoardToolbar from './BoardToolbar.tsx'
import { TASK_DRAFT_DRAG_TYPE, type BoardProps, type BoardTask } from '../types/board.ts'
import { categoryName } from '../../task-category/utils/categoryName.ts'
import DayCategoryBar from './DayCategoryBar.tsx'

const MINUTES_PER_DAY = 1440
const BASE_BOARD_HEIGHT_PX = 2400
const SNAP_MINUTES = 5
const MIN_DURATION_MINUTES = 5
const CLICK_DISTANCE_THRESHOLD_PX = 5
// Touch only: a press must be held this long, without moving, before it starts a drag (T002 R1).
const HOLD_TO_DRAG_MS = 100
// The live board opens with "now" this far below the top of the view.
const LIVE_SCROLL_OFFSET_PX = 260

const showTaskDuration = (minutesDuration: number) => {
    const h = Math.floor(minutesDuration / 60)
    const m = minutesDuration % 60
    if (h > 0 && m > 0) return `${h}h ${m}m`
    if (h > 0) return `${h}h`
    if (h < 0 && m > 0) return `${m}m`
    return `${m}m`
}

const snapMinutes = (minutes: number, step = SNAP_MINUTES) => Math.round(minutes / step) * step

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

/** The pointer that owns the current drag (the drag itself lives in `useTaskDrag`). */
type DragPointer = { pointerId: number; startClientY: number }

/**
 * `liveClock` (default true): the clock readout, now-line, current-task highlight and Now/Next
 * footer, always following the real time (no pause or time slider, F010). The setup screen
 * passes false: a default routine is a template with no "now", so the board opens at 06:00
 * instead (spec 003).
 *
 * `toolbarActions` (F002): page actions shown at the right end of the toolbar.
 * `toolbarMenuActions` (F010): page tools that fold into the toolbar's "More" menu when it is narrow.
 * `showFooter` (F002, default = liveClock): the "Now … · N min left / Next: … at HH:MM" footer.
 *
 * Side by side (F007 R11/R12), a parent can share one toolbar between boards:
 * `showToolbar` false hides this board's toolbar; `clock` (from useBoardClock) replaces
 * the board's own clock; `pushMode` replaces its own Push mode state; `scrollContainerRef`
 * receives the scrolling element (for scroll sync).
 * `onResetDay` / `resetDisabled` (F012) go to the toolbar; without `onResetDay` there is no Reset day.
 * `showCompletion` (default true) false hides the "Mark as done" checks (F007 Reality board).
 * Hold-to-drag, instant drop with a locked "Saving…" state, side-by-side lanes, the 3-task cap and Push mode: T002.
 * `label` is declared in `BoardProps` but ignored: the board always says "Timeline board" (changing that would change what screen readers announce).
 */
function EditingBoard<T extends BoardTask>({
  routine,
  categories,
  liveClock = true,
  toolbarStart = null,
  toolbarActions = null,
  toolbarMenuActions = null,
  showFooter = liveClock,
  onRequestCreateTask,
  onRequestEditTask,
  onPersistTaskChange,
  onToggleComplete,
  onRequestDeleteTask,
  showToolbar = true,
  clock: sharedClock,
  pushMode: sharedPushMode,
  onTogglePushMode,
  onResetDay,
  resetDisabled = false,
  scrollContainerRef,
  showCompletion = true,
  dropDraft = null,
}: BoardProps<T>) {
  // Task colours come from the backend palette; the stylesheet picks the light/dark pair (specs/F005).
  const { palette } = usePalette()
  // The board's own clock ticks only when no shared clock is passed.
  const ownClock = useBoardClock(liveClock && !sharedClock)
  const clock = sharedClock ?? ownClock
  const { currentTime } = clock
  // One zoom level shared by every board and saved to the account (specs/F006 FR-010, FR-011).
  const { zoom: zoomLevel } = useBoardZoom()
  const [deleteConfirmTask, setDeleteConfirmTask] = useState<T | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isToggling, setIsToggling] = useState(new Set<string | undefined>())
  // The press waiting to become a drag (null once armed, cancelled or released), and whether a drag is armed.
  const pressRef = useRef<{ timer: ReturnType<typeof setTimeout> | undefined; detach: () => void } | null>(null)
  const armedRef = useRef(false)
  const containerRef = useRef<HTMLElement | null>(null)
  const scrollContainerRefRef = useRef(scrollContainerRef)
  scrollContainerRefRef.current = scrollContainerRef
  const setScrollContainer = (element: HTMLElement | null) => {
    containerRef.current = element
    scrollContainerRefRef.current?.(element)
  }
  const trackRef = useRef<HTMLDivElement>(null)
  // Each task's `main` part, by id. A drag captures the pointer there, because a `wrap` part
  // (or the handle on it) can unmount mid-drag when the task stops crossing midnight (F011).
  const mainPartsRef = useRef(new Map<string | undefined, HTMLElement | null>())
  // With the capture on `main`, a press on a `wrap` part ends on `main`, so the browser sends the
  // click to their common parent (the track). Ignore that one click so it doesn't open "Add task".
  const ignoreTrackClickRef = useRef(false)

  const boardHeightPx = useMemo(() => BASE_BOARD_HEIGHT_PX * zoomLevel, [zoomLevel])
  const minutesPerPixel = useMemo(() => MINUTES_PER_DAY / boardHeightPx, [boardHeightPx])

  const tasks: T[] = routine?.tasks || [];
  const {
    pushMode,
    togglePushMode,
    drag,
    move,
    drop,
    cancel,
    positionOf,
    blocked,
    pending: isPending,
    notice,
    dismissNotice,
  } = useTaskDrag({ tasks, pushMode: sharedPushMode, onTogglePushMode, onPersistTaskChange })
  const pointerRef = useRef<DragPointer | null>(null)
  // F030: where the task dragged in from outside would start.
  const [dropStart, setDropStart] = useState<number | null>(null)

const [completedTasks, setCompletedTasks] = useState<Record<number, boolean>>(() => {
    return {}
  })

  // Without the live clock: open at 06:00, and again when another routine is shown
  // (Weekday/Weekend switch). A save keeps the same id, so it doesn't move the board.
  const boardHeightRef = useRef(boardHeightPx)
  const routineId = routine?.id
  useEffect(() => {
    if (liveClock || !routineId || !containerRef.current) {
      return
    }
    containerRef.current.scrollTop = scrollTopForMinutes(
      SETUP_SCROLL_ANCHOR_MINUTES,
      boardHeightRef.current,
      SETUP_SCROLL_OFFSET_PX,
    )
  }, [liveClock, routineId])

  // Live clock: show "now" once when the board mounts (specs/F005 FR-014). Clock ticks,
  // zoom, saves and date changes never move the view again (FR-015) — the board
  // isn't remounted on a date change, so don't key it by date.
  const hasCenteredRef = useRef(false)
  useLayoutEffect(() => {
    if (!liveClock || hasCenteredRef.current || !containerRef.current) {
      return
    }
    hasCenteredRef.current = true
    containerRef.current.scrollTop = scrollTopForMinutes(getCurrentMinutes(), boardHeightRef.current, LIVE_SCROLL_OFFSET_PX)
  }, [liveClock])

  // Zooming keeps the time of day at the top of the view in place (setup board and live clock).
  useLayoutEffect(() => {
    const previousHeight = boardHeightRef.current
    boardHeightRef.current = boardHeightPx
    if (previousHeight === boardHeightPx || !containerRef.current) {
      return
    }
    const topMinutes = minutesForScrollTop(containerRef.current.scrollTop, previousHeight)
    containerRef.current.scrollTop = scrollTopForMinutes(topMinutes, boardHeightPx)
  }, [boardHeightPx])



  // React's onTouchMove is passive, so the listener that stops the page scrolling while a drag is
  // armed is added by hand (T002 R1).
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const stopScroll = (event: TouchEvent) => {
      if (armedRef.current && event.cancelable) event.preventDefault()
    }
    container.addEventListener('touchmove', stopScroll, { passive: false })
    return () => container.removeEventListener('touchmove', stopScroll)
  }, [])

  useEffect(() => () => clearPress(), [])

  const footer = liveClock && showFooter ? nowAndNext(tasks, currentTime) : null

  const toggleTaskCompletion = async (task: T, index: number, event: MouseEvent) => {
    event.stopPropagation()
    if (onToggleComplete) {
      // Optimistic update: toggle immediately in local state for instant feedback
      setCompletedTasks((current) => ({
        ...current,
        [index]: !Boolean(task.completed),
      }))
      setIsToggling((prev) => new Set(prev).add(task.id))
      try {
        await onToggleComplete(task)
      } catch (err) {
        // Revert on failure
        setCompletedTasks((current) => ({
          ...current,
          [index]: Boolean(task.completed),
        }))
        console.error('Failed to toggle task completion:', err)
      } finally {
        setIsToggling((prev) => {
          const next = new Set(prev)
          next.delete(task.id)
          return next
        })
      }
      return
    }
    setCompletedTasks((current) => ({
      ...current,
      [index]: !current[index],
    }))
  }

  const handleTrackClick = (event: MouseEvent) => {
    if (isPending) {
      return
    }
    if (ignoreTrackClickRef.current) {
      ignoreTrackClickRef.current = false
      return
    }
    if (!trackRef.current || !onRequestCreateTask) {
      return
    }
    const rect = trackRef.current.getBoundingClientRect()
    const offsetY = event.clientY - rect.top
    const snapped = snapMinutes(offsetY * minutesPerPixel)
    const startMinutes = clamp(snapped, 0, MINUTES_PER_DAY - 30)

    onRequestCreateTask({ name: '', startTime: formatTime(startMinutes), durationMinutes: 30 })
  }

  /** The start under the pointer, or null when this drag can't be dropped here. */
  const draftStartAt = (event: DragEvent) => {
    if (!dropDraft || isPending || !trackRef.current || !event.dataTransfer.types.includes(TASK_DRAFT_DRAG_TYPE)) return null
    const offsetY = event.clientY - trackRef.current.getBoundingClientRect().top
    return dropStartMinutes(offsetY, minutesPerPixel, dropDraft.durationMinutes)
  }

  const handleDraftOver = (event: DragEvent) => {
    const start = draftStartAt(event)
    if (start === null) return
    event.preventDefault()
    setDropStart(start)
  }

  // Also fires when the pointer moves between children; only leaving the track clears the ghost.
  const handleDraftLeave = (event: DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropStart(null)
  }

  const handleDraftDrop = (event: DragEvent) => {
    const start = draftStartAt(event)
    setDropStart(null)
    if (start === null) return
    event.preventDefault()
    dropDraft?.onDrop(formatTime(start))
  }

  const clearPress = () => {
    const press = pressRef.current
    if (!press) return
    clearTimeout(press.timer)
    press.detach()
    pressRef.current = null
  }

  // Hold-to-drag (T002 R1), touch only: a press only becomes a drag after HOLD_TO_DRAG_MS without
  // moving more than the tolerance. Before that, a swipe scrolls the board and a tap opens the task.
  // With a mouse, the drag starts once the pointer moves past the tolerance. Until the drag is armed
  // the pointer is not captured; window listeners watch the press.
  const beginPress = (
    event: PointerEvent<HTMLElement>,
    mode: DragChange['mode'],
    task: T,
    originalStartMinutes: number,
    originalDurationMinutes: number,
  ) => {
    event.stopPropagation()
    if (isPending || (event.pointerType === 'mouse' && event.button !== 0)) {
      return
    }
    clearPress()
    const { pointerId, clientX: startX, clientY: startY } = event
    const captureTarget = mainPartsRef.current.get(task.id) ?? event.currentTarget
    const movedFar = (e: globalThis.PointerEvent) => Math.hypot(e.clientX - startX, e.clientY - startY) > CLICK_DISTANCE_THRESHOLD_PX

    const isTouch = event.pointerType === 'touch'
    const arm = () => {
      armedRef.current = true
      try {
        captureTarget.setPointerCapture(pointerId)
      } catch {
        // The pointer is already gone.
      }
      pointerRef.current = { pointerId, startClientY: startY }
      move({
        taskId: task.id,
        mode,
        originalStart: originalStartMinutes,
        originalDuration: originalDurationMinutes,
        liveStart: originalStartMinutes,
        liveDuration: originalDurationMinutes,
      })
    }

    // Touch: moving past the tolerance cancels the hold (it is a scroll), but the release is still
    // watched: the click that follows it must not reach the track and open "Add task".
    // Mouse and pen: there is no scroll to tell apart, so moving past the tolerance starts the drag.
    let moved = false
    const onMove = (e: globalThis.PointerEvent) => {
      if (e.pointerId === pointerId && !armedRef.current && !moved && movedFar(e)) {
        clearTimeout(pressRef.current?.timer)
        if (isTouch) {
          moved = true
        } else {
          arm()
        }
      }
    }
    const onUp = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId || armedRef.current) return
      const isTap = !moved && !movedFar(e)
      clearPress()
      if (isTap && mode === 'move') {
        onRequestEditTask?.(task)
      } else if (!isTap) {
        ignoreTrackClickRef.current = true
        setTimeout(() => {
          ignoreTrackClickRef.current = false
        }, 0)
      }
    }
    const onCancel = (e: globalThis.PointerEvent) => {
      if (e.pointerId === pointerId && !armedRef.current) clearPress()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)

    const timer = isTouch ? setTimeout(arm, HOLD_TO_DRAG_MS) : undefined

    pressRef.current = {
      timer,
      detach: () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onCancel)
      },
    }
  }

  const ownsDrag = (event: PointerEvent) => drag !== null && pointerRef.current?.pointerId === event.pointerId

  const handleDragPointerMove = (event: PointerEvent) => {
    if (!drag || !pointerRef.current || !ownsDrag(event)) {
      return
    }
    const deltaMinutes = snapMinutes((event.clientY - pointerRef.current.startClientY) * minutesPerPixel)

    if (drag.mode === 'move') {
      // The end may pass 24:00: the task then wraps to the top of the board (F011).
      // With overnight tasks off, a task that ends by 24:00 stays within the day (featureFlags).
      const latestStart = mayCrossMidnight(drag.originalStart, drag.originalDuration)
        ? MINUTES_PER_DAY - SNAP_MINUTES
        : MINUTES_PER_DAY - drag.originalDuration
      move({ ...drag, liveStart: clamp(drag.originalStart + deltaMinutes, 0, latestStart) })
    } else {
      const longest = mayCrossMidnight(drag.originalStart, drag.originalDuration)
        ? MINUTES_PER_DAY
        : MINUTES_PER_DAY - drag.originalStart
      move({ ...drag, liveDuration: clamp(drag.originalDuration + deltaMinutes, MIN_DURATION_MINUTES, longest) })
    }
  }

  const handleDragPointerUp = (event: PointerEvent) => {
    if (!drag || !ownsDrag(event)) {
      return
    }
    pointerRef.current = null
    armedRef.current = false
    clearPress()
    // The click (if any) follows this pointerup in the same turn; clear the flag after it.
    ignoreTrackClickRef.current = true
    setTimeout(() => {
      ignoreTrackClickRef.current = false
    }, 0)
    void drop(drag)
  }

  const handleDragPointerCancel = (event: PointerEvent) => {
    if (!drag || !ownsDrag(event)) {
      return
    }
    pointerRef.current = null
    armedRef.current = false
    clearPress()
    cancel()
  }

  const draggedTask = drag ? tasks.find((task) => task.id === drag.taskId) : undefined
  const draggedShown = draggedTask ? positionOf(draggedTask) : null

  // The overview is a sibling card above the board (every parent stacks the board in a column).
  return (
    <>
      <DayCategoryBar tasks={tasks} categories={categories} />
      <section className="ob-timeline-board" aria-label="Timeline board" aria-busy={isPending}>
        {showToolbar && (
          <div className={styles.toolbarWrap} inert={isPending}>
            <BoardToolbar
              clock={liveClock ? clock : null}
              pushMode={pushMode}
              onTogglePushMode={togglePushMode}
              onResetDay={onResetDay}
              resetDisabled={resetDisabled}
              start={toolbarStart}
              actions={toolbarActions}
              menuActions={toolbarMenuActions}
            />
          </div>
        )}

        <div ref={setScrollContainer} className="ob-board-scroll">
          <div
            ref={trackRef}
            className={[
              styles.track,
              pushMode ? styles.pushMode : ''
            ].filter(Boolean).join(' ')}
            style={{ height: `${boardHeightPx}px` }}
            data-saving={isPending ? 'true' : undefined}
            onClick={handleTrackClick}
            onDragOver={handleDraftOver}
            onDragLeave={handleDraftLeave}
            onDrop={handleDraftDrop}
            onContextMenu={(event) => {
              // A long press must not open the browser menu while it waits to become a drag.
              if (pressRef.current || armedRef.current) event.preventDefault()
            }}
          >
            {Array.from({ length: 25 }).map((_, index) => (
              <div
                key={`grid-${index}`}
                className={styles.hourLine}
                style={{ top: `${(index * 60 * 100) / MINUTES_PER_DAY}%` }}
              >
                <span>{`${index.toString().padStart(2, '0')}:00`}</span>
              </div>
            ))}

            <div className="ob-board-task-layer">
              {(() => {
                const items = tasks.map((task, index) => {
                  const stored = { start: parseTime(task.startTime), duration: task.durationMinutes }
                  const shown = positionOf(task)
                  // endTime wraps past midnight (22:00 + 8h → 06:00), so the duration comes from durationMinutes (F011).
                  return { task, index, start: shown.start, duration: shown.duration, storedStart: stored.start, storedDuration: stored.duration, segments: taskSegments(shown.start, shown.duration) }
                })
                // The dragged task floats full width on top (`.is-dragging`) and stays out of the lanes, so the
                // other tasks never shift sideways during a drag. Lanes are worked out again after the drop.
                const lanes = layoutLanes(
                  items
                    .filter((item) => item.task.id !== drag?.taskId)
                    .flatMap((item) =>
                      item.segments.map((segment) => ({ key: `${item.task.id}-${segment.part}`, start: segment.start, end: segment.end })),
                    ),
                )
                return items.flatMap(({ task, index, start: taskStartTime, duration: taskDuration, storedStart: storedStartTime, storedDuration, segments }) => {
                const isDragging = drag !== null && drag.taskId === task.id
                const taskEndTime = taskStartTime + taskDuration
                const category = categoryName(categories, task.categoryId)

                const isTogglingThis = isToggling.has(task.id)
                const isDone = onToggleComplete
                  ? (isTogglingThis ? Boolean(completedTasks[index]) : Boolean(task.completed))
                  : Boolean(completedTasks[index])
                const isActive = liveClock && segments.some((segment) => currentTime >= segment.start && currentTime < segment.end)

                return segments.map((segment, segmentIndex) => {
                  const { part } = segment
                  const top = (segment.start * 100) / MINUTES_PER_DAY
                  const height = ((segment.end - segment.start) * 100) / MINUTES_PER_DAY
                  const { lane, lanes: laneCount } = lanes.get(`${task.id}-${part}`) ?? { lane: 0, lanes: 1 }

                  return (
                  <div
                    key={`${task.id}-${part}`}
                    ref={part === 'main' ? (element) => {
                      mainPartsRef.current.set(task.id, element)
                      return () => {
                        mainPartsRef.current.delete(task.id)
                      }
                    } : undefined}
                    data-part={part}
                    data-blocked={isDragging && blocked ? 'true' : undefined}
                    onPointerDown={(event) => beginPress(event, 'move', task, storedStartTime, storedDuration)}
                    onPointerMove={handleDragPointerMove}
                    onPointerUp={handleDragPointerUp}
                    onPointerCancel={handleDragPointerCancel}
                    onClick={(event) => event.stopPropagation()}
                    className={[
                      'ob-board-task',
                      isDone ? 'is-done' : '',
                      isActive ? 'is-active is-current' : '',
                      isDragging ? 'is-dragging' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      top: `${top}%`,
                      height: `${height}%`,
                      left: `${(lane * 100) / laneCount}%`,
                      width: `${100 / laneCount}%`,
                      right: 'auto',
                      ...resolveTaskColor(task.color, palette),
                    }}
                  >
                    <div className={styles.taskContent}>
                      <span className="ob-board-task-name">
                        {task.todoId ? <ChecklistIcon size={12} title="From your to-do list" className={styles.todoMark} /> : null}
                        {task.name}
                      </span>
                      <span className="ob-board-task-time">
                        {formatTime(taskStartTime)} – {formatTime(taskEndTime)} · {showTaskDuration(taskDuration)}
                        {category ? ` · ${category}` : ''}
                      </span>
                    </div>

                    {showCompletion && part === 'main' && (
                    <button
                      type="button"
                      onClick={(event) => toggleTaskCompletion(task, index, event)}
                      onPointerDown={(event) => event.stopPropagation()}
                      className={[
                        styles.taskCheck,
                        isDone ? styles.checked : '',
                        isTogglingThis ? styles.toggling : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-label={isDone ? 'Mark as incomplete' : 'Mark as done'}
                      disabled={isTogglingThis}
                    >
                      {isTogglingThis ? '…' : isDone ? <CheckIcon size={14} strokeWidth={3} /> : null}
                    </button>
                    )}

                    {onRequestDeleteTask && part === 'main' && (
                      <button
                        type="button"
                        className="ob-board-task-delete"
                        onClick={(event) => {
                          event.stopPropagation()
                          setDeleteConfirmTask(task)
                        }}
                        onPointerDown={(event) => event.stopPropagation()}
                        aria-label={`Delete ${task.name}`}
                        title="Delete task"
                      >
                        ✕
                      </button>
                    )}

                    {segmentIndex === segments.length - 1 && (
                    <div
                      className="ob-board-task-resize-handle"
                      onPointerDown={(event) => beginPress(event, 'resize', task, storedStartTime, storedDuration)}
                      onPointerMove={(event) => {
                        event.stopPropagation()
                        handleDragPointerMove(event)
                      }}
                      onPointerUp={(event) => {
                        event.stopPropagation()
                        handleDragPointerUp(event)
                      }}
                      onPointerCancel={(event) => {
                        event.stopPropagation()
                        handleDragPointerCancel(event)
                      }}
                      onClick={(event) => event.stopPropagation()}
                      aria-hidden="true"
                    />
                    )}
                  </div>
                  )
                })
                })
              })()}
            </div>

            {dropDraft && dropStart !== null && (
              <div className="ob-board-task-layer" style={{ pointerEvents: 'none' }} aria-hidden="true">
                <div
                  className={styles.dropGhost}
                  style={{ top: `${(dropStart * 100) / MINUTES_PER_DAY}%`, height: `${(dropDraft.durationMinutes * 100) / MINUTES_PER_DAY}%` }}
                >
                  {formatTime(dropStart)} – {formatTime(dropStart + dropDraft.durationMinutes)}
                </div>
              </div>
            )}

            {draggedShown && (() => {
              // While dragging: start and end times and the duration in the time column (F017, resources/drag-time-indicator.png).
              const { start, duration } = draggedShown
              const end = start + duration
              // A task past midnight ends on the next day's top part (F011).
              const endPosition = end > MINUTES_PER_DAY ? end - MINUTES_PER_DAY : end
              const middle = (start + Math.min(end, MINUTES_PER_DAY)) / 2
              const at = (minutes: number) => ({ top: `${(minutes * 100) / MINUTES_PER_DAY}%` })
              const mark = (minutes: number, label: string) => (
                <div className={styles.dragMark} style={at(minutes)}>
                  <i className={styles.dragLineLeft} />
                  <span>{label}</span>
                  <div className={styles.dragLineTrack}><i className={styles.dragLineRight} /></div>
                </div>
              )
              return (
                <div aria-hidden="true">
                  {mark(start, formatTime(start))}
                  {mark(endPosition, formatTime(end))}
                  <div className={styles.dragDuration} style={at(middle)}>{showTaskDuration(duration)}</div>
                </div>
              )
            })()}

            {liveClock && (
              <div
                className="ob-board-now-line"
                style={{ top: `${(currentTime * 100) / MINUTES_PER_DAY}%` }}
                aria-hidden="true"
              >
                <span className="ob-board-now-pill">{formatTime(currentTime)}</span>
              </div>
            )}
          </div>
        </div>

        {isPending && (
          <div role="status" className={styles.saving}>
            <span className="visually-hidden">Saving…</span>
            <span className={styles.dot} aria-hidden="true" />
            <span className={styles.dot} aria-hidden="true" />
            <span className={styles.dot} aria-hidden="true" />
          </div>
        )}

        {footer && (
          <div className={styles.footer} aria-live="polite">
            <span className={styles.footerNow}>
              {footer.now ? (
                <>
                  <span className={styles.footerLabel}>Now</span>
                  <strong>{footer.now.name}</strong> · {formatMinutesLeft(footer.now.minutesLeft)}
                </>
              ) : (
                <span className={styles.footerLabel}>Nothing scheduled right now</span>
              )}
            </span>
            {footer.next ? (
              <span className="ob-board-footer-next">
                Next: {footer.next.name} at {footer.next.startTime}
              </span>
            ) : null}
          </div>
        )}

        <BoardNotice message={notice} tone="error" onDismiss={dismissNotice} />

        <ConfirmDialog
          isOpen={deleteConfirmTask !== null}
          message={`Remove "${deleteConfirmTask?.name ?? 'this task'}" from your schedule?`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          isLoading={isDeleting}
          onConfirm={async () => {
            if (!deleteConfirmTask) return
            setIsDeleting(true)
            try {
              await onRequestDeleteTask?.(deleteConfirmTask)
            } finally {
              setIsDeleting(false)
              setDeleteConfirmTask(null)
            }
          }}
          onCancel={() => setDeleteConfirmTask(null)}
        />
      </section>
    </>
  )
}

export default EditingBoard
