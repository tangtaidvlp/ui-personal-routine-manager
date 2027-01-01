/** "HH:MM" → minutes from 00:00; null when it isn't a time of day. */
export function parseClock(text: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (!match) return null
  const minutes = Number(match[1]) * 60 + Number(match[2])
  return Number(match[2]) < 60 && minutes <= 1439 ? minutes : null
}

/** Minutes from 00:00 → "HH:MM". 1440 is "24:00"; anything later is that time the next day. */
export function formatClock(minutes: number): string {
  const inDay = minutes > 1440 ? minutes - 1440 : minutes
  return `${String(Math.floor(inDay / 60)).padStart(2, '0')}:${String(inDay % 60).padStart(2, '0')}`
}
