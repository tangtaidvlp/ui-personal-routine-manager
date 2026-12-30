import { useId, useState, useTransition, type FormEvent } from 'react'
import { FlagIcon } from '../../../components/icons/index.ts'
import { ApiError } from '../../../lib/api.ts'
import { nextPriority, priorityLabel } from '../utils/priority.ts'
import { emptyTodoRequest, validateTodo } from '../utils/todoRules.ts'
import type { TodoPriority, TodoRequest } from '../types/todo.ts'
import styles from './TodoQuickAdd.module.css'

type TodoQuickAddProps = {
  inputId: string
  /** Saves the to-do; throws (ApiError) when the server refuses. */
  onAdd: (request: TodoRequest) => Promise<void>
  /** The panel's field: title and Enter only. */
  isCompact?: boolean
}

/** Title and Enter. A refused save keeps what the user typed. */
function TodoQuickAdd({ inputId, onAdd, isCompact = false }: TodoQuickAddProps) {
  const errorId = useId()
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<TodoPriority | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [added, setAdded] = useState('')
  const [isSaving, startSaving] = useTransition()
  const flagName = priority ? `${priorityLabel(priority)} priority. Change` : 'Add a priority'

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return
    const result = validateTodo({ ...emptyTodoRequest(title), priority })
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
        setPriority(null)
        setAdded(`Added: ${result.value.title}`)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Couldn't add the to-do. Please try again.")
      }
    })
  }

  return (
    <form className={styles.form} data-compact={isCompact || undefined} onSubmit={handleSubmit} noValidate>
      <div className={styles.box}>
        <label htmlFor={inputId} className="visually-hidden">
          Add a to-do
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
          placeholder="Add a to-do"
        />
        {isCompact ? null : (
          <>
            <button type="button" className={styles.flag} data-priority={priority ?? undefined} onClick={() => setPriority(nextPriority(priority))} aria-label={flagName} title={flagName}>
              <FlagIcon size={18} fill={priority ? 'currentColor' : 'none'} />
              {priority ? priorityLabel(priority) : null}
            </button>
            {title.trim() ? (
              <button type="submit" className={`ui-btn ui-btn-primary ${styles.add}`} disabled={isSaving}>
                Add
              </button>
            ) : null}
          </>
        )}
      </div>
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
