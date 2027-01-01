import { CalendarIcon, CheckIcon, PencilIcon, TrashIcon } from '../../../components/icons/index.ts'
import type { Todo, TodoPriority } from '../types/todo.ts'
import PrioritySwitch from './PrioritySwitch.tsx'
import styles from './TodoActions.module.css'

export type TodoActionHandlers = {
  onChangePriority: (todo: Todo, priority: TodoPriority | null) => void
  onFinish: (todo: Todo) => void
  onSchedule: (todo: Todo) => void
  onEdit: (todo: Todo) => void
  onDelete: (todo: Todo) => void
}

/** What a row's "…" offers: the items of the web menu and of the phone card. */
function TodoActions({ todo, onChangePriority, onFinish, onSchedule, onEdit, onDelete }: TodoActionHandlers & { todo: Todo }) {
  return (
    <>
      <div className={styles.priority} data-keep-open>
        <PrioritySwitch value={todo.priority} onChange={(priority) => onChangePriority(todo, priority)} />
      </div>
      <button type="button" onClick={() => onFinish(todo)}>
        <CheckIcon size={20} />
        Mark as done
      </button>
      <button type="button" onClick={() => onSchedule(todo)}>
        <CalendarIcon size={20} />
        Schedule
      </button>
      <button type="button" onClick={() => onEdit(todo)}>
        <PencilIcon size={20} />
        Edit
      </button>
      <div className={styles.line} role="separator" />
      <button type="button" data-tone="danger" onClick={() => onDelete(todo)}>
        <TrashIcon size={20} />
        Delete
      </button>
    </>
  )
}

export default TodoActions
