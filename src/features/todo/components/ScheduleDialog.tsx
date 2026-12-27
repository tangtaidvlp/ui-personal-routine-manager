import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ApiError } from '../../../lib/api.ts'
import { useDialogFocus } from '../../walkthrough/hooks/useDialogFocus.ts'
import { DEFAULT_BLOCK_MINUTES, nextQuarterHour, scheduleError } from '../utils/scheduleForm.ts'
import { isScheduled } from '../utils/todoViews.ts'
import type { Todo } from '../types/todo.ts'

type ScheduleDialogProps = {
  todo: Todo
  /** `yyyy-MM-dd`: the day filled in at first. */
  defaultDate: string
  today: string
  /** Both throw (ApiError) when the server refuses. */
  onSchedule: (date: string, startTime: string) => Promise<unknown>
  onUnschedule: () => Promise<unknown>
  onClose: () => void
}

/** Put a to-do on the timeline without dragging. */
function ScheduleDialog({ todo, defaultDate, today, onSchedule, onUnschedule, onClose }: ScheduleDialogProps) {
  const headingId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const [date, setDate] = useState(defaultDate)
  const [startTime, setStartTime] = useState(() => nextQuarterHour())
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useDialogFocus(dialogRef, true)

  const save = async (action: () => Promise<unknown>) => {
    setError(null)
    setIsSaving(true)
    try {
      await action()
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't change the schedule. Please try again.")
      setIsSaving(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const message = scheduleError(date, startTime, todo.durationMinutes ?? DEFAULT_BLOCK_MINUTES, today)
    if (message) setError(message)
    else void save(() => onSchedule(date, startTime))
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !isSaving) onClose()
  }

  return (
    <div className="ob-modal-backdrop" onClick={isSaving ? undefined : onClose} onKeyDown={handleKeyDown}>
      <div ref={dialogRef} className="ob-modal" role="dialog" aria-modal="true" aria-labelledby={headingId} tabIndex={-1} onClick={(event) => event.stopPropagation()}>
        <div className="ob-modal-header">
          <h2 id={headingId}>Schedule: {todo.title}</h2>
          <button type="button" className="ob-modal-close" onClick={onClose} aria-label="Close" disabled={isSaving}>
            ×
          </button>
        </div>
        <form className="ob-modal-body" onSubmit={handleSubmit} noValidate>
          {error ? (
            <div className="ob-modal-error" role="alert">
              {error}
            </div>
          ) : null}
          <label className="ob-modal-field">
            <span>Day</span>
            <input type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
          <label className="ob-modal-field">
            <span>Start time</span>
            <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
          </label>
          <div className="ob-modal-actions">
            {isScheduled(todo, today) ? (
              <button type="button" className="ob-modal-btn ob-modal-btn-secondary" onClick={() => void save(onUnschedule)} disabled={isSaving}>
                Unschedule
              </button>
            ) : null}
            <button type="button" className="ob-modal-btn ob-modal-btn-secondary" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="ob-modal-btn ob-modal-btn-primary" disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ScheduleDialog
