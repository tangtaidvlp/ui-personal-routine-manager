import type { CSSProperties, MouseEvent, PointerEvent, Ref } from 'react'
import { CheckIcon, ChecklistIcon } from '../../../components/icons/index.ts'
import type { BoardTask } from '../types/board.ts'
import type { DragChange } from '../utils/dragPreview.ts'
import type { TaskSegment } from '../utils/taskSegments.ts'
import styles from './TaskBlock.module.css'

type TaskBlockProps = {
  ref?: Ref<HTMLDivElement>
  task: BoardTask
  part: TaskSegment['part']
  timeText: string
  isDone: boolean
  isNow: boolean
  isDragging: boolean
  isBlocked: boolean
  isToggling: boolean
  style: CSSProperties
  onPress: (event: PointerEvent<HTMLElement>, mode: DragChange['mode']) => void
  onPointerMove: (event: PointerEvent) => void
  onPointerUp: (event: PointerEvent) => void
  onPointerCancel: (event: PointerEvent) => void
  /** Absent = no "Mark as done" circle. */
  onToggleDone?: (event: MouseEvent) => void
  onDelete?: () => void
  hasResizeHandle: boolean
}

/** One drawn part of a task on the timeline. The board owns position, state and the drag. */
function TaskBlock({
  ref,
  task,
  part,
  timeText,
  isDone,
  isNow,
  isDragging,
  isBlocked,
  isToggling,
  style,
  onPress,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onToggleDone,
  onDelete,
  hasResizeHandle,
}: TaskBlockProps) {
  /** The handle's events must not also reach the card's handlers. */
  const fromHandle = (handler: (event: PointerEvent) => void) => (event: PointerEvent) => {
    event.stopPropagation()
    handler(event)
  }

  return (
    <div
      ref={ref}
      data-part={part}
      data-blocked={isBlocked ? 'true' : undefined}
      onPointerDown={(event) => onPress(event, 'move')}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClick={(event) => event.stopPropagation()}
      className={['ob-board-task', isDone ? 'is-done' : '', isNow ? 'is-active is-current' : '', isDragging ? 'is-dragging' : '']
        .filter(Boolean)
        .join(' ')}
      style={style}
    >
      <div className={styles.taskContent}>
        <span className="ob-board-task-name">
          {task.todoId ? <ChecklistIcon size={12} title="From your to-do list" className={styles.todoMark} /> : null}
          {task.name}
        </span>
        <span className="ob-board-task-time">{timeText}</span>
      </div>

      {onToggleDone && (
        <button
          type="button"
          onClick={onToggleDone}
          onPointerDown={(event) => event.stopPropagation()}
          className={[styles.taskCheck, isDone ? styles.checked : '', isToggling ? styles.toggling : ''].filter(Boolean).join(' ')}
          aria-label={isDone ? 'Mark as incomplete' : 'Mark as done'}
          disabled={isToggling}
        >
          {isToggling ? '…' : isDone ? <CheckIcon size={14} strokeWidth={3} /> : null}
        </button>
      )}

      {onDelete && (
        <button
          type="button"
          className="ob-board-task-delete"
          onClick={(event) => {
            event.stopPropagation()
            onDelete()
          }}
          onPointerDown={(event) => event.stopPropagation()}
          aria-label={`Delete ${task.name}`}
          title="Delete task"
        >
          ✕
        </button>
      )}

      {hasResizeHandle && (
        <div
          className="ob-board-task-resize-handle"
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
