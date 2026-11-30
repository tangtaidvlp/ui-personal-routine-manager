import { apiRequest } from '../../../lib/api.ts'
import { currentLocalTime } from '../../../lib/localTime.ts'
import type { ChatHistoryMessage } from '../types/chatHistory.ts'

export type CheckInResult = { posted: true; message: ChatHistoryMessage } | { posted: false }

const NOT_POSTED: CheckInResult = { posted: false }

/** Reads the check-in response; anything but a well-formed posted message means not posted. */
export function parseCheckInResponse(raw: unknown): CheckInResult {
  const data = raw as { posted?: unknown; message?: Partial<ChatHistoryMessage> | null } | null
  const m = data?.message
  if (
    data?.posted !== true ||
    !m ||
    typeof m.seq !== 'number' ||
    m.role !== 'assistant' ||
    typeof m.content !== 'string' ||
    typeof m.createdAt !== 'string'
  ) {
    return NOT_POSTED
  }
  return { posted: true, message: { seq: m.seq, role: m.role, content: m.content, createdAt: m.createdAt } }
}

/** Asks for today's morning check-in; the server posts at most one per local day (specs/F023 check-in-api.md). */
export async function postCheckIn(userId: string): Promise<CheckInResult> {
  const data = await apiRequest<unknown>(`/api/v1/users/${encodeURIComponent(userId)}/buddy/check-in`, {
    method: 'POST',
    json: { localTime: currentLocalTime() },
  })
  return parseCheckInResponse(data)
}
