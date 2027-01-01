import PhoneCard from '../../../components/PhoneCard.tsx'
import { XIcon } from '../../../components/icons/index.ts'
import type { Todo } from '../types/todo.ts'
import TodoActions, { type TodoActionHandlers } from './TodoActions.tsx'
import styles from './TodoOptionsCard.module.css'

type TodoOptionsCardProps = TodoActionHandlers & {
  /** Absent = closed. */
  todo: Todo | undefined
  onClose: () => void
}

/** The phone's "…" of a row. Picking an action closes it; the priority switch doesn't. */
function TodoOptionsCard({ todo, onClose, onFinish, onSchedule, onEdit, onDelete, onChangePriority }: TodoOptionsCardProps) {
  const closeThen = (action: (picked: Todo) => void) => (picked: Todo) => {
    onClose()
    action(picked)
  }

  return (
    <PhoneCard isOpen={todo !== undefined} onClose={onClose} label="To-do options">
      {todo ? (
        <div className={styles.content}>
          <div className={styles.header}>
            <h2 className={styles.title}>{todo.title}</h2>
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
              <XIcon size={20} />
            </button>
          </div>
          <TodoActions
            todo={todo}
            onChangePriority={onChangePriority}
            onFinish={closeThen(onFinish)}
            onSchedule={closeThen(onSchedule)}
            onEdit={closeThen(onEdit)}
            onDelete={closeThen(onDelete)}
          />
        </div>
      ) : null}
    </PhoneCard>
  )
}

export default TodoOptionsCard
