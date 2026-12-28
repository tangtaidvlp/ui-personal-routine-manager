import { useContext, useState, useTransition } from 'react'
import AuthContext from '../../../context/AuthContext.ts'
import { ApiError } from '../../../lib/api.ts'
import { publishBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import type { TodoDeletion } from '../../buddy-chat/types/buddyReply.ts'
import { deleteTodo } from '../api/todos.ts'
import styles from './TodoDeletionCard.module.css'

/** Deletes one; already gone counts as deleted. */
async function isDeleted(userId: string, todoId: string): Promise<boolean> {
  try {
    await deleteTodo(userId, todoId)
    return true
  } catch (err) {
    return err instanceof ApiError && err.status === 404
  }
}

/** To-dos Buddy proposes to delete. Nothing is deleted until the user clicks Delete. */
function TodoDeletionCard({ todos }: { todos: TodoDeletion[] }) {
  const { user } = useContext(AuthContext)
  const [remaining, setRemaining] = useState(todos)
  const [isKept, setIsKept] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)
  const [isDeleting, startDeleting] = useTransition()

  const handleDelete = () => {
    const userId = user?.id
    if (!userId) return
    setHasFailed(false)
    startDeleting(async () => {
      const results = await Promise.all(remaining.map((todo) => isDeleted(userId, todo.id)))
      const left = remaining.filter((_, index) => !results[index])
      setRemaining(left)
      setHasFailed(left.length > 0)
      if (left.length < remaining.length) publishBuddyChanges([{ scope: 'TODO' }])
    })
  }

  const isActionable = !isKept && remaining.length > 0

  return (
    <section className={`ui-card ${styles.card}`} aria-label="Delete to-dos">
      <p className={styles.title}>Delete these to-dos?</p>
      <ul className={styles.list}>
        {todos.map((todo) => (
          <li key={todo.id}>{todo.title}</li>
        ))}
      </ul>
      {isActionable ? (
        <div className={styles.actions}>
          <button type="button" className="ui-btn ui-btn-ghost" onClick={() => setIsKept(true)} disabled={isDeleting}>
            Keep
          </button>
          <button type="button" className="ui-btn ui-btn-primary" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      ) : null}
      <p className={styles.status} role="status">
        {remaining.length === 0 ? 'Deleted.' : null}
        {isKept ? 'Not deleted.' : null}
        {isActionable && hasFailed ? `Couldn't delete: ${remaining.map((todo) => todo.title).join(', ')}. Try again.` : null}
      </p>
    </section>
  )
}

export default TodoDeletionCard
