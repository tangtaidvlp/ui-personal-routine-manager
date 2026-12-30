import { parseClock } from './clockText.ts'

type PlacedTask = { id?: string; name: string; startTime: string; durationMinutes: number }

/** The earliest other task sharing a minute with this slot, on a 1440-minute cycle (an overnight task wraps). */
export function findClash<T extends PlacedTask>(tasks: T[], start: number, duration: number, ownId?: string): T | undefined {
  const after = (from: number, to: number) => (to - from + 1440) % 1440
  return [...tasks]
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .find((task) => {
      const other = parseClock(task.startTime.slice(0, 5))
      if (other === null || (ownId !== undefined && task.id === ownId)) return false
      return after(start, other) < duration || after(other, start) < task.durationMinutes
    })
}
