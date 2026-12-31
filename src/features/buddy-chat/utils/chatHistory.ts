import type { ChatHistoryMessage, ChatHistoryPage } from '../types/chatHistory.ts'

/** A bubble in BuddyChat. Stored messages carry `seq`; the greeting and live/error bubbles do not. */
export type ChatItem = {
  id: string
  role: 'user' | 'bot'
  text: string
  isError: boolean
  seq?: number
  /** ISO time; the greeting has none. */
  sentAt?: string
}

/** Map stored messages to chat bubbles. */
export function toChatItems(messages: ChatHistoryMessage[]): ChatItem[] {
  return messages.map((m) => ({
    id: `h-${m.seq}`,
    seq: m.seq,
    role: m.role === 'assistant' ? 'bot' : 'user',
    text: m.content,
    isError: false,
    sentAt: m.createdAt,
  }))
}

/**
 * Insert older stored messages after the greeting bubbles (Buddy's, no seq, no time)
 * and before everything else, skipping seqs already shown. Live bubbles stay last.
 */
export function prependOlder(current: ChatItem[], older: ChatItem[]): ChatItem[] {
  const shown = new Set(current.filter((c) => c.seq !== undefined).map((c) => c.seq))
  const fresh = older
    .filter((o) => o.seq !== undefined && !shown.has(o.seq))
    .sort((a, b) => (a.seq as number) - (b.seq as number))
  if (fresh.length === 0) return current

  let head = 0
  const isGreeting = (item: ChatItem) => item.role === 'bot' && item.seq === undefined && !item.sentAt
  while (head < current.length && isGreeting(current[head])) head += 1
  return [...current.slice(0, head), ...fresh, ...current.slice(head)]
}

/** Cursor for the next older page, or null when the start has been reached. */
export function nextCursor(page: ChatHistoryPage): number | null {
  return page.hasMore ? page.nextBefore : null
}
