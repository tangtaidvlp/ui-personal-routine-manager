/**
 * The read-only end shown under Duration (F011): "Ends 06:00 (next day)" when the task passes 24:00,
 * else "Ends HH:MM". Null when the start isn't HH:MM or the duration isn't positive.
 */
export function endsLabel(startTime: string, durationMinutes: number): string | null {
  const match = /^(\d{2}):(\d{2})/.exec(startTime)
  if (!match || !Number.isFinite(durationMinutes) || durationMinutes < 1) {
    return null
  }
  const end = Number(match[1]) * 60 + Number(match[2]) + durationMinutes
  const wrapped = end % 1440
  const hhmm = `${Math.floor(wrapped / 60).toString().padStart(2, '0')}:${(wrapped % 60).toString().padStart(2, '0')}`
  return end > 1440 ? `Ends ${hhmm} (next day)` : `Ends ${hhmm}`
}
