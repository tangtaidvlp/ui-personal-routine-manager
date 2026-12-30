import type { CSSProperties, MouseEvent, PointerEvent, Ref } from 'react'
import { CheckIcon } from '../../../components/icons/index.ts'
import type { BoardTask } from '../types/board.ts'
import type { DragChange } from '../utils/dragPreview.ts'
import { needsInkTick } from '../../palette/utils/taskColor.ts'
import { taskTimeText, type TaskLayout } from '../utils/taskCard.ts'
import type { TaskSegment } from '../utils/taskSegments.ts'
import styles from './TaskBlock.module.css'

type TaskBlockProps = {
  ref?: Ref<HTMLDivElement>
  task: BoardTask
  part: TaskSegment['part']
  start: number
  duration: number
  /** Set only for the task happening now. */
  minutesLeft?: number
  layout: TaskLayout
  isPhone: boolean
  isDone: boolean
  isDragging: boolean
  isBlocked: boolean
  isToggling: boolean
  /** Position, plus the task's colour variables (`resolveTaskColor`). */
  style: CSSProperties & { '--task-accent-light'?: string; '--task-accent-dark'?: string }
  /** Keyboard "open"; pointer taps are told apart from drags by the board. */
  onOpen: () => void
  onPress: (event: PointerEvent<HTMLElement>, mode: DragChange['mode']) => void
  onPointerMove: (event: PointerEvent) => void
  onPointerUp: (event: PointerEvent) => void
  onPointerCancel: (event: PointerEvent) => void
  /** Absent = no "Mark as done" circle. */
  onToggleDone?: (event: MouseEvent) => void
  hasResizeHandle: boolean
}

/** Unresolved colours use the neutral grey accent: light in the light theme, dark in the dark one. */
const tickOn = (accent: string | undefined, fallback: 'ink' | 'white') => {
  if (!accent) return fallback
  return needsInkTick(accent) ? 'ink' : 'white'
}

/** One drawn part of a task on the timeline. The board owns position, state and the drag. */
function TaskBlock({
  ref,
  task,
  part,
  start,
  duration,
  minutesLeft,
  layout,
  isPhone,
  isDone,
  isDragging,
  isBlocked,
  isToggling,
  style,
  onOpen,
  onPress,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onToggleDone,
  hasResizeHandle,
}: TaskBlockProps) {
  const isNow = minutesLeft !== undefined && !isDone

  /** The handle's events must not also reach the card's handlers. */
  const fromHandle = (handler: (event: PointerEvent) => void) => (event: PointerEvent) => {
    event.stopPropagation()
    handler(event)
  }

  return (
    <div
      ref={ref}
      data-part={part}
      data-state={isDone ? 'done' : isNow ? 'now' : 'coming'}
      data-layout={layout}
      data-dragging={isDragging ? 'true' : undefined}
      data-blocked={isBlocked ? 'true' : undefined}
      data-tick-light={tickOn(style['--task-accent-light'], 'ink')}
      data-tick-dark={tickOn(style['--task-accent-dark'], 'white')}
      onPointerDown={(event) => onPress(event, 'move')}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClick={(event) => event.stopPropagation()}
      className={`ob-board-task ${styles.card}`}
      style={style}
    >
      <button
        type="button"
        className={styles.open}
        // detail 0 = Enter or Space; a pointer click is handled by the press.
        onClick={(event) => {
          if (event.detail === 0) onOpen()
        }}
        // The other part of an overnight task is the same control.
        tabIndex={part === 'wrap' ? -1 : undefined}
      >
        <span className={styles.text}>
          <span className={`ob-board-task-name ${styles.name}`}>{task.name}</span>
          <span className={`ob-board-task-time ${styles.time}`}>
            {taskTimeText({ start, duration, minutesLeft: isNow ? minutesLeft : undefined, isPhone, layout })}
          </span>
        </span>
      </button>

      {onToggleDone && (
        <button
          type="button"
          onClick={onToggleDone}
          onPointerDown={(event) => event.stopPropagation()}
          className={styles.check}
          aria-label={isDone ? 'Mark as incomplete' : 'Mark as done'}
          disabled={isToggling}
        >
          <span className={styles.circle}>{isDone ? <CheckIcon size={14} strokeWidth={3.2} /> : null}</span>
        </button>
      )}

      {hasResizeHandle && (
        <div
          className={styles.resizeHandle}
          onPointerDown={(event) => onPress(event, 'resize')}
          onPointerMove={fromHandle(onPointerMove)}
          onPointerUp={fromHandle(onPointerUp)}
          onPointerCancel={fromHandle(onPointerCancel)}
          onClick={(event) => event.stopPropagation()}
          aria-hidden="true"
        />
      )}
    </div>
  )
}

export default TaskBlock
