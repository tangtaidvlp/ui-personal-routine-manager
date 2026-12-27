import type { Todo, TodoPriority } from '../types/todo.ts'
import { todoCheckId, todoEditId, todoScheduleId } from '../utils/todoElementIds.ts'
import { formatDay, isOverdue, isScheduled } from '../utils/todoViews.ts'
import styles from './TodoRow.module.css'

const PRIORITY_LABEL: Record<TodoPriority, string> = { HIGH: 'High priority', MEDIUM: 'Medium priority', LOW: 'Low priority' }

type TodoRowProps = {
  todo: Todo
  /** `yyyy-MM-dd`. */
  today: string
  categoryName?: string
  onToggleDone: (todo: Todo) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
  onSchedule: (todo: Todo) => void
}

function TodoRow({ todo, today, categoryName, onToggleDone, onEdit, onDelete, onSchedule }: TodoRowProps) {
  const isLate = isOverdue(todo, today)
  const { scheduled, steps } = todo

  return (
    <li className={styles.row}>
      <input
        id={todoCheckId(todo.id)}
        type="checkbox"
        className={styles.check}
        checked={todo.done}
        onChange={() => onToggleDone(todo)}
        aria-label={`Done: ${todo.title}`}
      />
      <div className={styles.body}>
        <p className={styles.title} data-done={todo.done || undefined}>
          {todo.title}
        </p>
        <div className={styles.meta}>
          {todo.dueDate ? (
            <span className={isLate ? styles.overdue : undefined}>
              {isLate ? <span aria-hidden="true">⚠ </span> : null}
              {isLate ? 'Overdue' : 'Due'}: {formatDay(todo.dueDate)}
            </span>
          ) : null}
          {todo.priority ? <span>{PRIORITY_LABEL[todo.priority]}</span> : null}
          {categoryName ? <span>{categoryName}</span> : null}
          {steps.length > 0 ? (
            <span>
              Steps {steps.filter((step) => step.done).length}/{steps.length}
            </span>
          ) : null}
          {scheduled && isScheduled(todo, today) ? (
            <span>
              Scheduled {formatDay(scheduled.date)}, {scheduled.startTime}
            </span>
          ) : null}
        </div>
      </div>
      <div className={styles.actions}>
        {todo.done ? null : (
          <button type="button" id={todoScheduleId(todo.id)} className="ui-btn ui-btn-ghost" onClick={() => onSchedule(todo)} aria-label={`Schedule to-do: ${todo.title}`}>
            Schedule
          </button>
        )}
        <button type="button" id={todoEditId(todo.id)} className="ui-btn ui-btn-ghost" onClick={() => onEdit(todo)} aria-label={`Edit to-do: ${todo.title}`}>
          Edit
        </button>
        <button type="button" className="ui-btn ui-btn-danger-text" onClick={() => onDelete(todo)} aria-label={`Delete to-do: ${todo.title}`}>
          Delete
        </button>
      </div>
    </li>
  )
}

export default TodoRow
