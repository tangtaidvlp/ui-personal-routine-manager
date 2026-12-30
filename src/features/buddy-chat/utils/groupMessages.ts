import type { ChatItem } from './chatHistory.ts'

/** A break this long puts a time label between two messages. */
const BREAK_MS = 15 * 60 * 1000

export type ThreadRow<T extends ChatItem> =
  | { kind: 'time'; key: string; label: string }
  /** `isFirst` / `isLast`: the ends of a run of bubbles from one side. */
  | { kind: 'message'; item: T; isFirst: boolean; isLast: boolean }

function sentDate(item: ChatItem): Date | null {
  const date = new Date(item.sentAt ?? Number.NaN)
  return Number.isNaN(date.getTime()) ? null : date
}

/** "08:05" today, "Yesterday 08:05", else "28 Dec 08:05" (device time). */
function timeLabel(date: Date, now: Date): string {
  const time = [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
  const day = date.toDateString()
  if (day === now.toDateString()) return time
  if (day === new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString()) return `Yesterday ${time}`
  return `${date.getDate()} ${date.toLocaleString('en-US', { month: 'short' })} ${time}`
}

/** The thread as drawn: time labels before a break or a new day, and bubbles that know their place in a group. */
export function groupMessages<T extends ChatItem>(items: T[], now: Date): ThreadRow<T>[] {
  let previous: Date | null = null
  const labels = items.map((item) => {
    const date = sentDate(item)
    if (!date) return null
    const isBreak = !previous || date.getTime() - previous.getTime() >= BREAK_MS || date.toDateString() !== previous.toDateString()
    previous = date
    return isBreak ? timeLabel(date, now) : null
  })
  return items.flatMap((item, index) => {
    const label = labels[index]
    const message: ThreadRow<T> = {
      kind: 'message',
      item,
      isFirst: label !== null || items[index - 1]?.role !== item.role,
      isLast: items[index + 1]?.role !== item.role || labels[index + 1] !== null,
    }
    return label === null ? [message] : [{ kind: 'time', key: `time-${item.id}`, label }, message]
  })
}
