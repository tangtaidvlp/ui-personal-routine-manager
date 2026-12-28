import { useId, useState, useTransition, type FormEvent } from 'react'
import { ApiError } from '../../../lib/api.ts'
import { emptyTodoRequest, validateTodo } from '../utils/todoRules.ts'
import type { TodoRequest } from '../types/todo.ts'
import styles from './TodoQuickAdd.module.css'

type TodoQuickAddProps = {
  inputId: string
  /** Saves the to-do; throws (ApiError) when the server refuses. */
  onAdd: (request: TodoRequest) => Promise<void>
}

/** Title and Enter. A refused save keeps what the user typed. */
function TodoQuickAdd({ inputId, onAdd }: TodoQuickAddProps) {
  const errorId = useId()
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [added, setAdded] = useState('')
  const [isSaving, startSaving] = useTransition()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return
    const result = validateTodo(emptyTodoRequest(title))
    setAdded('')
    if (!result.ok) {
      setError(result.message)
      return
    }
    setError(null)
    startSaving(async () => {
      try {
        await onAdd(result.value)
        setTitle('')
        setAdded(`Added: ${result.value.title}`)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Couldn't add the to-do. Please try again.")
      }
    })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId} className="visually-hidden">
        New to-do title
      </label>
      {/* readOnly, not disabled: the field keeps focus while saving. */}
      <input
        id={inputId}
        className={styles.input}
        type="text"
        value={title}
        readOnly={isSaving}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Add a to-do and press Enter"
      />
      <button type="submit" className="ui-btn ui-btn-primary" disabled={isSaving}>
        Add
      </button>
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      <p className="visually-hidden" role="status">
        {added}
      </p>
    </form>
  )
}

export default TodoQuickAdd
