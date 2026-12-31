import { useRef, useState, useEffect, useLayoutEffect, useCallback, type ReactNode, type RefObject, type UIEvent } from 'react'
import { nextCursor, prependOlder, toChatItems, type ChatItem } from '../utils/chatHistory.ts'
import type { GoalProposal, TodoDeletion } from '../types/buddyReply.ts'
import { fetchBuddyHistory, sendBuddyMessage } from '../api/buddyChat.ts'
import { recordAppEvent } from '../../app-events/api/appEvents.ts'
import { currentBuddyPage } from '../utils/buddyPageStore.ts'
import { publishBuddyChanges } from '../utils/buddyChanges.ts'
import { appendIfNew, useBuddyMessages } from '../utils/buddyMessages.ts'
import ChatComposer from './ChatComposer.tsx'
import ChatThread, { type ChatBubble, type HistoryState } from './ChatThread.tsx'
import styles from './BuddyChat.module.css'

// Load older history when the thread is scrolled to within this many px of the top.
const LOAD_OLDER_THRESHOLD_PX = 40

function createChatMessage(role: ChatItem['role'], text: string, isError = false): ChatBubble {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    role,
    text,
    isError,
    sentAt: new Date().toISOString(),
  }
}

type BuddyChatProps = {
  userId: string
  /** Buddy's opening words, one bubble each. */
  greeting: string[]
  /** An example message under the greeting, sent when pressed; only while the conversation is empty. */
  suggestion?: string
  /** Renders a goal proposal under Buddy's reply (the page supplies the card, so this feature never imports one). */
  renderProposal?: (proposal: GoalProposal) => ReactNode
  /** Renders the confirm card for to-dos Buddy proposes to delete (F030). */
  renderTodoDeletion?: (todos: TodoDeletion[]) => ReactNode
  inputRef?: RefObject<HTMLInputElement | null>
}

/**
 * The user's one Buddy conversation (F022): the stored history (F004, newest page first, older pages load
 * when the thread is scrolled to the top) under the greeting, and the message box. Each message is sent with the
 * page in view; what the reply changed is published to the pages (`publishBuddyChanges`).
 * A goal proposal (F013) in a reply is shown by `renderProposal` as a confirm card under the reply.
 */
function BuddyChat({ userId, greeting, suggestion, renderProposal, renderTodoDeletion, inputRef: externalInputRef }: BuddyChatProps) {
  const [prompt, setPrompt] = useState('')
  const ownInputRef = useRef<HTMLInputElement>(null)
  const inputRef = externalInputRef ?? ownInputRef
  const [messages, setMessages] = useState<ChatBubble[]>(() =>
    greeting.map((text, index) => ({ id: `greeting-${index}`, role: 'bot', text, isError: false })),
  )
  const [hasNoHistory, setHasNoHistory] = useState(false)
  const [isSendingChat, setIsSendingChat] = useState(false)
  const threadRef = useRef<HTMLDivElement>(null)
  // History paging (F004). status: 'idle' | 'loading' | 'error'
  const [history, setHistory] = useState<HistoryState>({ status: 'idle', hasMore: false, nextBefore: null })
  const loadingRef = useRef(false)
  const mountedRef = useRef(true)
  // scrollHeight before an older page is prepended, so the reading position can be kept.
  const prependAnchorRef = useRef<number | null>(null)

  // Buddy's own message (the morning check-in) joins the thread; a history page that has it too adds no copy.
  useBuddyMessages((message) => setMessages((current) => appendIfNew(current, message)))

  const lastMessageId = messages[messages.length - 1]?.id

  // Scroll to the bottom when a message is added at the end (not when older ones are prepended).
  useEffect(() => {
    if (!threadRef.current) {
      return
    }
    threadRef.current.scrollTop = threadRef.current.scrollHeight
  }, [lastMessageId, isSendingChat])

  // Keep the reading position after older messages are prepended.
  useLayoutEffect(() => {
    const thread = threadRef.current
    const prevHeight = prependAnchorRef.current
    if (!thread || prevHeight === null) {
      return
    }
    prependAnchorRef.current = null
    thread.scrollTop += thread.scrollHeight - prevHeight
  }, [messages])

  const loadPage = useCallback(async (before?: number | null) => {
    if (loadingRef.current) {
      return
    }
    loadingRef.current = true
    setHistory((current) => ({ ...current, status: 'loading' }))
    try {
      const page = await fetchBuddyHistory(userId, before)
      if (!mountedRef.current) {
        return
      }
      if (before != null && threadRef.current) {
        prependAnchorRef.current = threadRef.current.scrollHeight
      }
      setMessages((current) => prependOlder(current, toChatItems(page.messages)))
      if (before == null) setHasNoHistory(page.messages.length === 0)
      const cursor = nextCursor(page)
      setHistory({ status: 'idle', hasMore: cursor !== null, nextBefore: cursor })
    } catch {
      if (mountedRef.current) {
        // Keep hasMore/nextBefore so the next scroll-up retries (FR-013: chat stays usable).
        setHistory((current) => ({ ...current, status: 'error' }))
      }
    } finally {
      loadingRef.current = false
    }
  }, [userId])

  // Load the newest page once on mount.
  useEffect(() => {
    mountedRef.current = true
    void loadPage(null)
    return () => {
      mountedRef.current = false
    }
  }, [loadPage])

  const loadOlder = () => {
    if (history.hasMore && history.nextBefore !== null) {
      void loadPage(history.nextBefore)
    }
  }

  const handleThreadScroll = (event: UIEvent<HTMLDivElement>) => {
    if (event.currentTarget.scrollTop <= LOAD_OLDER_THRESHOLD_PX && history.status !== 'loading') {
      loadOlder()
    }
  }

  const send = async (message: string) => {
    if (isSendingChat) return

    try {
      setIsSendingChat(true)
      setMessages((current) => [...current, createChatMessage('user', message)])
      setPrompt('')
      const { reply, goalProposal, changes, todoDeletion } = await sendBuddyMessage(userId, message, currentBuddyPage())
      setMessages((current) => [...current, { ...createChatMessage('bot', reply), goalProposal, todoDeletion }])
      publishBuddyChanges(changes)
      recordAppEvent(userId, 'BUDDY_MESSAGE')
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message'
      setMessages((current) => [...current, createChatMessage('bot', errorMessage, true)])
    } finally {
      setIsSendingChat(false)
      requestAnimationFrame(() => {
        inputRef.current?.focus()
      })
    }
  }

  return (
    <div className={styles.chat}>
      <ChatThread
        messages={messages}
        history={history}
        isSending={isSendingChat}
        threadRef={threadRef}
        onScroll={handleThreadScroll}
        onLoadOlder={loadOlder}
        renderProposal={renderProposal}
        renderTodoDeletion={renderTodoDeletion}
        footer={
          suggestion && hasNoHistory && messages.length === greeting.length ? (
            <button type="button" className={styles.suggestion} onClick={() => void send(suggestion)}>
              {suggestion}
            </button>
          ) : null
        }
      />
      <ChatComposer value={prompt} onChange={setPrompt} onSend={(message) => void send(message)} isSending={isSendingChat} inputRef={inputRef} />
    </div>
  )
}

export default BuddyChat
