import type { DailyTask } from '../types/dailyRoutine.ts'
import { toDateInputValue } from './dateInput.ts'

type Timed = Pick<DailyTask, 'startTime' | 'durationMinutes' | 'completed'>

/** An untouched task (completed null) counts as done once it has ended (F025). */
function passed(task: Timed, date: string, now: Date): boolean {
  const today = toDateInputValue(now)
  if (date !== today) return date < today
  const [hours, minutes] = task.startTime.split(':').map(Number)
  // durationMinutes, not endTime: an overnight task ends after midnight, so not yet today.
  return hours * 60 + minutes + task.durationMinutes <= now.getHours() * 60 + now.getMinutes()
}

export function shownDone(task: Timed, date: string, now: Date): boolean {
  return task.completed ?? passed(task, date, now)
}

/** The value a click on the done box saves: back to untouched while the task is running or ahead. */
export function nextCompleted(task: Timed, date: string, now: Date): boolean | null {
  if (!shownDone(task, date, now)) return true
  return passed(task, date, now) ? false : null
}
