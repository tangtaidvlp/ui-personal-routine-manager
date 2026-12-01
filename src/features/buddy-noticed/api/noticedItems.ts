import { apiRequest } from '../../../lib/api.ts'
import type { NoticedItem } from '../types/noticedItem.ts'
import { parseNoticedItems } from '../utils/noticedItems.ts'

/** What Buddy noticed API (specs/F021 contracts/noticed-items-api.md). */

const itemsPath = (userId: string) => `/api/v1/users/${encodeURIComponent(userId)}/noticed-items`

export async function fetchNoticedItems(userId: string): Promise<NoticedItem[]> {
  return parseNoticedItems(await apiRequest<unknown>(itemsPath(userId), { method: 'GET' }))
}

export async function clearNoticedItem(userId: string, id: string): Promise<void> {
  await apiRequest<void>(`${itemsPath(userId)}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function clearAllNoticedItems(userId: string): Promise<void> {
  await apiRequest<void>(itemsPath(userId), { method: 'DELETE' })
}
