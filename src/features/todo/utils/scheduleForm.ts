import { DURATION_MAX_MINUTES, ENDS_AFTER_MIDNIGHT, PAST_DAY } from './todoRules.ts'

/** A to-do without an estimate gets a 30-minute block. */
export const DEFAULT_BLOCK_MINUTES = 30

const QUARTER = 15

/** "HH:mm" of the next quarter hour, never past 23:45. */
export function nextQuarterHour(now: Date = new Date()): string {
  const minutes = Math.min(Math.ceil((now.getHours() * 60 + now.getMinutes()) / QUARTER) * QUARTER, DURATION_MAX_MINUTES - QUARTER)
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

/** The first broken rule of a day and time for a block, or null. */
export function scheduleError(date: string, startTime: string, durationMinutes: number, today: string): string | null {
  if (!date || !startTime) return 'Pick a day and a time.'
  if (date < today) return PAST_DAY
  const [hours, minutes] = startTime.split(':').map(Number)
  return hours * 60 + minutes + durationMinutes > DURATION_MAX_MINUTES ? ENDS_AFTER_MIDNIGHT : null
}
