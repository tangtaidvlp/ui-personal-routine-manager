import { useRef, useState } from 'react'
import { ApiError } from '../../../lib/api.ts'
import { joinDuration, splitDuration } from '../../board/utils/duration.ts'
import CategoryPills from '../../task-category/components/CategoryPills.tsx'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import FormDialog from '../../../components/FormDialog.tsx'
import { validateTodo } from '../utils/todoRules.ts'
import type { Todo, TodoPriority, TodoRequest } from '../types/todo.ts'
import TodoStepsEditor, { type DraftStep } from './TodoStepsEditor.tsx'
import styles from './TodoEditDialog.module.css'

type TodoEditDialogProps = {
  todo: Todo
  categories: TaskCategory[]
  /** The categories failed to load: offer a retry; the stored category is kept. */
  hasCategoriesError: boolean
  onRetryCategories: () => void
  /** Saves every field; throws (ApiError) when the server refuses. */
  onSave: (request: TodoRequest) => Promise<void>
  onClose: () => void
}

function TodoEditDialog({ todo, categories, hasCategoriesError, onRetryCategories, onSave, onClose }: TodoEditDialogProps) {
  const initialDuration = todo.durationMinutes === null ? null : splitDuration(todo.durationMinutes)
  const nextKeyRef = useRef(todo.steps.length)

  const [title, setTitle] = useState(todo.title)
  const [notes, setNotes] = useState(todo.notes ?? '')
  const [dueDate, setDueDate] = useState(todo.dueDate ?? '')
  const [priority, setPriority] = useState<TodoPriority | ''>(todo.priority ?? '')
  const [hours, setHours] = useState(initialDuration ? String(initialDuration.hours) : '')
  const [minutes, setMinutes] = useState(initialDuration ? String(initialDuration.minutes) : '')
  const [categoryId, setCategoryId] = useState(todo.categoryId ?? '')
  const [steps, setSteps] = useState<DraftStep[]>(() => todo.steps.map((step, key) => ({ ...step, key })))
  const [newStepText, setNewStepText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const withNewStep = () => (newStepText.trim() ? [...steps, { text: newStepText.trim(), done: false, key: nextKeyRef.current }] : steps)

  const addStep = () => {
    if (!newStepText.trim()) return
    setSteps(withNewStep())
    nextKeyRef.current += 1
    setNewStepText('')
  }

  const handleSubmit = async () => {
    const result = validateTodo({
      title,
      notes,
      dueDate: dueDate || null,
      priority: priority || null,
      durationMinutes: hours === '' && minutes === '' ? null : joinDuration(Number(hours), Number(minutes)),
      categoryId: categoryId || null,
      // A step typed but not added is saved too.
      steps: withNewStep().map(({ text, done }) => ({ text, done })),
    })
    if (!result.ok) {
      setError(result.message)
      return
    }
    setError(null)
    setIsSaving(true)
    try {
      await onSave(result.value)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save the to-do. Please try again.")
      setIsSaving(false)
    }
  }

  return (
    <FormDialog
      isOpen
      onClose={onClose}
      title="Edit to-do"
      onSubmit={() => void handleSubmit()}
      error={error}
      isBusy={isSaving}
      footer={
        <>
          <button type="button" className="ui-btn" onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      <label className="ui-field">
        <span>Title</span>
        <input data-autofocus type="text" value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>

      <label className="ui-field">
        <span>Notes</span>
        <textarea value={notes} rows={3} onChange={(event) => setNotes(event.target.value)} />
      </label>

      <div className={styles.row}>
        <label className="ui-field">
          <span>Due date</span>
          <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </label>
        <label className="ui-field">
          <span>Priority</span>
          <select value={priority} onChange={(event) => setPriority(event.target.value as TodoPriority | '')}>
            <option value="">None</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </label>
      </div>

      <fieldset className={styles.duration}>
        <legend>Estimated duration</legend>
        <label className="ui-field">
          <span>Hours</span>
          <input type="number" min={0} max={24} value={hours} onChange={(event) => setHours(event.target.value)} />
        </label>
        <label className="ui-field">
          <span>Minutes</span>
          <input type="number" min={0} max={59} value={minutes} onChange={(event) => setMinutes(event.target.value)} />
        </label>
      </fieldset>

      {hasCategoriesError && categories.length === 0 ? (
        <div className="ui-field" role="alert">
          <span>Couldn&apos;t load categories.</span>
          <button type="button" className="ui-btn" onClick={onRetryCategories}>
            Retry
          </button>
        </div>
      ) : null}

      {categories.length > 0 ? <CategoryPills categories={categories} value={categoryId} onChange={setCategoryId} /> : null}

      <TodoStepsEditor steps={steps} newText={newStepText} onChange={setSteps} onNewTextChange={setNewStepText} onAdd={addStep} />
    </FormDialog>
  )
}

export default TodoEditDialog
