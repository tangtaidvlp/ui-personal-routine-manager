import type { HTMLAttributes, ReactNode } from 'react'
import { FlagIcon } from '../../../components/icons/index.ts'
import { priorityLabel } from '../utils/priority.ts'
import { todoCheckId, todoEditId } from '../utils/todoElementIds.ts'
import { dueText, formatDay, isOverdue, isScheduled } from '../utils/todoViews.ts'
import type { Todo } from '../types/todo.ts'
import styles from './TodoRow.module.css'

type TodoRowProps = {
  todo: Todo
  /** `yyyy-MM-dd`. */
  today: string
  categoryName?: string
  onFinish: (todo: Todo) => void
  onEdit: (todo: Todo) => void
  /** The "…" button. */
  menu: ReactNode
  dragProps?: HTMLAttributes<HTMLLIElement>
}

/** One open to-do. */
function TodoRow({ todo, today, categoryName, onFinish, onEdit, menu, dragProps }: TodoRowProps) {
  const { scheduled, steps, priority } = todo
  const due = dueText(todo, today)

  return (
    <li className={styles.row} data-priority={priority ?? undefined} {...dragProps}>
      <input
        id={todoCheckId(todo.id)}
        type="checkbox"
        className={styles.check}
        checked={false}
        onChange={() => onFinish(todo)}
        aria-label={`Done: ${todo.title}`}
      />
      <div className={styles.body}>
        <button type="button" id={todoEditId(todo.id)} className={styles.title} onClick={() => onEdit(todo)} aria-label={`Edit to-do: ${todo.title}`}>
          {todo.title}
        </button>
        <span className={styles.meta}>
          {due ? <span className={isOverdue(todo, today) ? styles.overdue : undefined}>{due}</span> : null}
          {scheduled && isScheduled(todo, today) ? (
            <span>
              Scheduled {formatDay(scheduled.date, today)}, {scheduled.startTime}
            </span>
          ) : null}
          {steps.length > 0 ? (
            <span aria-label={`${steps.filter((step) => step.done).length} of ${steps.length} steps done`} role="img">
              {steps.filter((step) => step.done).length}/{steps.length}
            </span>
          ) : null}
          {categoryName ? <span>{categoryName}</span> : null}
        </span>
      </div>
      {priority ? (
        <span className={styles.flag} role="img" aria-label={`${priorityLabel(priority)} priority`} title={`${priorityLabel(priority)} priority`}>
          <FlagIcon size={18} />
        </span>
      ) : null}
      <div className={styles.menu}>{menu}</div>
    </li>
  )
}

export default TodoRow
