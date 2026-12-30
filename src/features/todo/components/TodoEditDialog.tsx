import { useRef, useState } from 'react'
import { ApiError } from '../../../lib/api.ts'
import LengthPicker from '../../board/components/LengthPicker.tsx'
import CategoryPills from '../../task-category/components/CategoryPills.tsx'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import FormDialog from '../../../components/FormDialog.tsx'
import { validateTodo } from '../utils/todoRules.ts'
import type { Todo, TodoPriority, TodoRequest } from '../types/todo.ts'
import PrioritySwitch from './PrioritySwitch.tsx'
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
  onDelete: () => void
  onClose: () => void
}

function TodoEditDialog({ todo, categories, hasCategoriesError, onRetryCategories, onSave, onDelete, onClose }: TodoEditDialogProps) {
  const nextKeyRef = useRef(todo.steps.length)

  const [title, setTitle] = useState(todo.title)
  const [notes, setNotes] = useState(todo.notes ?? '')
  const [dueDate, setDueDate] = useState(todo.dueDate ?? '')
  const [priority, setPriority] = useState<TodoPriority | null>(todo.priority)
  const [durationMinutes, setDurationMinutes] = useState(todo.durationMinutes)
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
      priority,
      durationMinutes,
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
          <button type="button" className={`ui-btn ui-btn-danger-text ${styles.delete}`} onClick={onDelete} disabled={isSaving}>
            Delete
          </button>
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

      <PrioritySwitch value={priority} onChange={setPriority} />

      <label className="ui-field">
        <span>Due date</span>
        <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
      </label>

      <div className={styles.length}>
        <span aria-hidden="true">Estimated duration</span>
        <LengthPicker value={durationMinutes} onChange={setDurationMinutes} onClear={() => setDurationMinutes(null)} />
      </div>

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

      <label className="ui-field">
        <span>Notes</span>
        <textarea value={notes} rows={3} onChange={(event) => setNotes(event.target.value)} />
      </label>
    </FormDialog>
  )
}

export default TodoEditDialog
