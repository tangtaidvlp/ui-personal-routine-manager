/** Times as the task form types them (F035 R3): a number keyboard has no colon, so `1605` reads as 16:05. */
export function parseClock(text: string, { allowsMidnightEnd = false } = {}): number | null {
  const match = /^(\d{1,2}):?(\d{2})$/.exec(text.trim())
  if (!match) return null
  const minutes = Number(match[1]) * 60 + Number(match[2])
  const last = allowsMidnightEnd ? 1440 : 1439
  return Number(match[2]) < 60 && minutes <= last ? minutes : null
}

/** Minutes from 00:00 → "HH:MM". 1440 is "24:00"; anything later is that time the next day. */
export function formatClock(minutes: number): string {
  const inDay = minutes > 1440 ? minutes - 1440 : minutes
  return `${String(Math.floor(inDay / 60)).padStart(2, '0')}:${String(inDay % 60).padStart(2, '0')}`
}
