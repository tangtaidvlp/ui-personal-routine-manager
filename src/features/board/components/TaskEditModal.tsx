import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../../lib/api.ts'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import FormDialog from '../../../components/FormDialog.tsx'
import Switch from '../../../components/Switch.tsx'
import PaletteSwatches from '../../palette/components/PaletteSwatches.tsx'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import CategoryPills from '../../task-category/components/CategoryPills.tsx'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import { formatClock, parseClock } from '../utils/clockText.ts'
import { endsLabel } from '../utils/duration.ts'
import { mayCrossMidnight } from '../utils/overnight.ts'
import { findClash } from '../utils/taskClash.ts'
import LengthPicker from './LengthPicker.tsx'
import TimeField from './TimeField.tsx'
import styles from './TaskEditModal.module.css'

export type TaskFormValue = {
  id?: string
  name: string
  startTime: string
  durationMinutes: number
  /** Notes: the form has no field; what is stored is sent back. */
  description?: string
  /** Palette id or #RRGGBB (specs/F005). */
  color?: string | null
  /** F017: may overlap other tasks. */
  overlay?: boolean
  /** F026: null = no category. */
  categoryId?: string | null
  /** F030: the linked to-do; shown as a link, not saved. */
  todoId?: string | null
}

export type TaskEditModalProps = {
  isOpen: boolean
  mode: 'create' | 'edit'
  draftTask: TaskFormValue | null
  /** The tasks of the board being edited, for the overlap check. */
  tasks?: TaskFormValue[]
  onClose: () => void
  onSubmitTask: (mode: 'create' | 'edit', task: TaskFormValue) => Promise<unknown>
  onSaved: () => void | Promise<void>
  onDeleteTask?: (task: TaskFormValue) => void
  /** Default true. False hides the overlap switch and check (Reality tasks). */
  showOverlay?: boolean
  /** F026: the user's categories. Absent hides the Category field (Reality tasks have none). */
  categories?: TaskCategory[]
  /** F026: the categories failed to load; shows a retry in place of the Category field. The task's category is left as stored. */
  categoriesError?: boolean
  onRetryCategories?: () => void
}

type TaskFormProps = Omit<TaskEditModalProps, 'isOpen' | 'draftTask'> & { draftTask: TaskFormValue }

const MINUTES_PER_DAY = 1440

/** Mounted while the dialog is open, so every opening starts from the draft. */
function TaskForm({ mode, draftTask, tasks = [], onClose, onSubmitTask, onSaved, onDeleteTask, showOverlay = true, categories, categoriesError, onRetryCategories }: TaskFormProps) {
  const originalStart = parseClock(draftTask.startTime.slice(0, 5)) ?? 0
  const [name, setName] = useState(draftTask.name)
  const [start, setStart] = useState(originalStart)
  const [duration, setDuration] = useState(draftTask.durationMinutes)
  // Create drafts arrive with the routine's next round-robin colour pre-selected (FR-004).
  const [color, setColor] = useState(draftTask.color ?? null)
  const [overlay, setOverlay] = useState(draftTask.overlay ?? false)
  const [categoryId, setCategoryId] = useState(draftTask.categoryId ?? '')
  const [openTime, setOpenTime] = useState<'start' | 'end' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const startRef = useRef<HTMLButtonElement>(null)
  const problemRef = useRef<HTMLParagraphElement>(null)
  const overlayId = useId()
  const { palette } = usePalette()

  // With overnight tasks off, only a task that already crosses midnight may end after 24:00 (featureFlags).
  const isStored = draftTask.id !== undefined
  const canCross = mayCrossMidnight(isStored ? originalStart : 0, isStored ? draftTask.durationMinutes : 0)
  const end = start + duration
  // A task left where it was is never refused (spec US2.2).
  const isUnmoved = isStored && start === originalStart && duration === draftTask.durationMinutes && overlay === (draftTask.overlay ?? false)
  const clash = showOverlay && !overlay && !isUnmoved ? findClash(tasks, start, duration, draftTask.id) : undefined

  const timeProblem = !canCross && end > MINUTES_PER_DAY
    ? 'The task must end by 24:00.'
    : clash
      ? `This runs into ${clash.name}, ${formatClock(parseClock(clash.startTime.slice(0, 5))!)} to ${formatClock(parseClock(clash.startTime.slice(0, 5))! + clash.durationMinutes)}. Pick another time or let it overlap.`
      : null
  const hasValidLength = duration >= 1 && duration <= MINUTES_PER_DAY
  const canSave = Boolean(name.trim()) && hasValidLength && !timeProblem

  const toggleTime = (time: 'start' | 'end') => setOpenTime(openTime === time ? null : time)

  const changeEnd = (minutes: number) => {
    if (minutes > start) setDuration(minutes - start)
    else if (canCross && minutes < start) setDuration(minutes - start + MINUTES_PER_DAY)
  }

  const handleSubmit = async () => {
    if (isSaving) return
    if (!name.trim()) {
      setError('Give this task a name.')
      nameRef.current?.focus()
      return
    }
    if (!canSave) {
      startRef.current?.focus()
      problemRef.current?.scrollIntoView?.({ block: 'nearest' })
      return
    }

    const task: TaskFormValue = {
      id: draftTask.id,
      name: name.trim(),
      startTime: formatClock(start),
      durationMinutes: duration,
      description: draftTask.description,
      color: color ?? undefined,
      ...(showOverlay ? { overlay } : {}),
      ...(categories ? { categoryId: categoryId || null } : {}),
    }

    setIsSaving(true)
    setError(null)
    try {
      await onSubmitTask(mode, task)
      await onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save task.')
      setIsSaving(false)
    }
  }

  return (
    <>
      <FormDialog
        isOpen
        onClose={onClose}
        title={mode === 'create' ? 'Add a task' : 'Edit task'}
        onSubmit={() => void handleSubmit()}
        error={error}
        footer={
          <>
            {mode === 'edit' && onDeleteTask ? (
              <button type="button" className={`ui-btn ui-btn-danger-text ${styles.delete}`} onClick={() => setShowDeleteConfirm(true)} disabled={isSaving}>
                Delete
              </button>
            ) : null}
            <button type="button" className={`ui-btn ${styles.cancel}`} onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className={`ui-btn ui-btn-primary ${styles.save}`} aria-disabled={!canSave || undefined} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save task'}
            </button>
          </>
        }
      >
        <div className={styles.when}>
          <input
            ref={nameRef}
            data-autofocus
            type="text"
            className={styles.name}
            aria-label="Task name"
            placeholder="What are you doing?"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError(null)
            }}
          />
          <div className={styles.times}>
            <TimeField label="Starts" value={start} isOpen={openTime === 'start'} onToggle={() => toggleTime('start')} onChange={setStart} buttonRef={startRef} />
            <TimeField
              label="Ends"
              value={end}
              min={canCross ? undefined : start + 1}
              allowsMidnightEnd
              isOpen={openTime === 'end'}
              onToggle={() => toggleTime('end')}
              onChange={changeEnd}
            />
          </div>
          <LengthPicker value={duration} onChange={setDuration} />
          {canCross && end > MINUTES_PER_DAY ? <p className={styles.nextDay}>{endsLabel(formatClock(start), duration)}</p> : null}
          {timeProblem ? (
            <p ref={problemRef} className={styles.problem} role="status">
              {timeProblem}
            </p>
          ) : null}
        </div>

        {categoriesError && !categories ? (
          <div className="ui-field" role="alert">
            <span>Couldn&apos;t load categories.</span>
            <button type="button" className="ui-btn" onClick={onRetryCategories}>
              Retry
            </button>
          </div>
        ) : null}

        {categories ? <CategoryPills categories={categories} value={categoryId} onChange={setCategoryId} /> : null}

        <div>
          <div className={styles.label} aria-hidden="true">Colour</div>
          <PaletteSwatches value={color} onChange={setColor} palette={palette} />
        </div>

        {showOverlay ? (
          <label className={styles.overlay} htmlFor={overlayId}>
            Can overlap other tasks
            <Switch id={overlayId} checked={overlay} onChange={(event) => setOverlay(event.target.checked)} />
          </label>
        ) : null}

        {draftTask.todoId ? (
          <Link className={styles.todoLink} to={`/todos?open=${encodeURIComponent(draftTask.todoId)}`}>
            Open to-do
          </Link>
        ) : null}
      </FormDialog>

      {/* A sibling, so its events don't bubble into the form; it opens on top. */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        message={`Remove "${draftTask.name}" from your schedule?`}
        onConfirm={() => {
          onDeleteTask?.(draftTask)
          setShowDeleteConfirm(false)
          onClose()
        }}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  )
}

function TaskEditModal({ isOpen, draftTask, ...form }: TaskEditModalProps) {
  return isOpen && draftTask ? <TaskForm draftTask={draftTask} {...form} /> : null
}

export default TaskEditModal
