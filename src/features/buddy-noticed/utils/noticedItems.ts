import type { NoticedItem } from '../types/noticedItem.ts'

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function toItem(raw: unknown): NoticedItem | null {
  if (!raw || typeof raw !== 'object') return null
  const { id, kind, text, noticedOn } = raw as Record<string, unknown>
  if (typeof id !== 'string' || !id || typeof kind !== 'string') return null
  if (typeof text !== 'string' || !text.trim()) return null
  if (typeof noticedOn !== 'string' || !ISO_DATE.test(noticedOn)) return null
  return { id, kind, text, noticedOn }
}

/** API payload → items: keeps well-formed ones, drops malformed ones, `[]` for a bad payload. */
export function parseNoticedItems(raw: unknown): NoticedItem[] {
  const items = raw && typeof raw === 'object' ? (raw as { items?: unknown }).items : null
  if (!Array.isArray(items)) return []
  return items.map(toItem).filter((item): item is NoticedItem => item !== null)
}

/** "2026-11-17" → "Noticed 17 Nov"; an unreadable date gives "Noticed". */
export function formatNoticedOn(isoDate: string): string {
  const match = ISO_DATE.exec(isoDate)
  const month = match ? MONTHS[Number(match[2]) - 1] : undefined
  return month ? `Noticed ${Number(match![3])} ${month}` : 'Noticed'
}
