import { formatTime } from './dragSession.ts'
import type { TaskDraft } from '../types/board.ts'

const MINUTES_PER_DAY = 1440

/** A blank 30-minute task starting at the next half hour (never later than 23:30). */
export function nextDefaultDraftTask(now: Date = new Date()): TaskDraft {
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const rounded = Math.min(Math.ceil(nowMinutes / 30) * 30, MINUTES_PER_DAY - 30)
  return { name: '', startTime: formatTime(rounded), durationMinutes: 30 }
}
