import { useState } from 'react'
import { ApiError } from '../../../lib/api.ts'
import FormDialog from '../../../components/FormDialog.tsx'
import TimeField from '../../board/components/TimeField.tsx'
import { formatClock, parseClock } from '../../board/utils/clockText.ts'
import { DEFAULT_BLOCK_MINUTES, nextQuarterHour, scheduleError } from '../utils/scheduleForm.ts'
import { isScheduled } from '../utils/todoViews.ts'
import type { Todo } from '../types/todo.ts'
import styles from './ScheduleDialog.module.css'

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
  const [date, setDate] = useState(defaultDate)
  const [startMinutes, setStartMinutes] = useState(() => parseClock(nextQuarterHour()) ?? 0)
  const [isTimeOpen, setIsTimeOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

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

  const handleSubmit = () => {
    const startTime = formatClock(startMinutes)
    const message = scheduleError(date, startTime, todo.durationMinutes ?? DEFAULT_BLOCK_MINUTES, today)
    if (message) setError(message)
    else void save(() => onSchedule(date, startTime))
  }

  return (
    <FormDialog
      isOpen
      onClose={onClose}
      title={`Schedule: ${todo.title}`}
      onSubmit={handleSubmit}
      error={error}
      isBusy={isSaving}
      footer={
        <>
          {isScheduled(todo, today) ? (
            <button type="button" className={`ui-btn ${styles.unschedule}`} onClick={() => void save(onUnschedule)} disabled={isSaving}>
              Unschedule
            </button>
          ) : null}
          <button type="button" className="ui-btn" onClick={onClose} disabled={isSaving}>
            Cancel
          </button>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Schedule'}
          </button>
        </>
      }
    >
      <label className="ui-field">
        <span>Day</span>
        <input type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} />
      </label>
      <div className={styles.time}>
        <TimeField label="Start" value={startMinutes} isOpen={isTimeOpen} onToggle={() => setIsTimeOpen(!isTimeOpen)} onChange={setStartMinutes} />
      </div>
    </FormDialog>
  )
}

export default ScheduleDialog
