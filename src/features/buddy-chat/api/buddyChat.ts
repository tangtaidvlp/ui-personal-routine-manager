import { ApiError, apiRequest } from '../../../lib/api.ts'
import { currentLocalTime } from '../../../lib/localTime.ts'
import { assertChatHistoryPage, type ChatHistoryPage } from '../types/chatHistory.ts'
import type { BuddyPage } from '../types/buddyPage.ts'
import type { BuddyReply } from '../types/buddyReply.ts'
import { parseBuddyReply } from '../utils/buddyReply.ts'

/** Sends one message to Buddy, with the page in view (specs/F022 contracts/buddy-chat-api.md). */
export async function sendBuddyMessage(userId: string, message: string, page: BuddyPage): Promise<BuddyReply> {
  const data = await apiRequest<unknown>(`/api/v1/users/${encodeURIComponent(userId)}/buddy/messages`, {
    method: 'POST',
    json: { message, page, localTime: currentLocalTime() },
  })
  return parseBuddyReply(data)
}

/** One page of the user's one Buddy conversation (F004 paging). Omit `before` for the newest page. */
export async function fetchBuddyHistory(userId: string, before?: number | null): Promise<ChatHistoryPage> {
  const query = before != null ? `?before=${before}` : ''
  const data = await apiRequest<unknown>(`/api/v1/users/${encodeURIComponent(userId)}/buddy/messages${query}`, { method: 'GET' })
  try {
    assertChatHistoryPage(data)
  } catch {
    throw new ApiError(502, 'Invalid chat history payload')
  }
  return data
}
