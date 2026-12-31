import { useEffect, useRef, type ReactNode, type RefObject, type UIEvent } from 'react'
import ReactMarkdown from 'react-markdown'
import { BuddyFace, ThumbIcon } from '../../../components/icons/index.ts'
import type { GoalProposal, TodoDeletion } from '../types/buddyReply.ts'
import type { ChatItem } from '../utils/chatHistory.ts'
import { groupMessages } from '../utils/groupMessages.ts'
import { isBuddyAsleep } from '../utils/isBuddyAsleep.ts'
import styles from './ChatThread.module.css'

export const THUMBS_UP = '👍'
const FACE_SIZE = 28

/** A bubble, plus the proposals Buddy attached to it (shown by the render props). */
export type ChatBubble = ChatItem & { goalProposal?: GoalProposal | null; todoDeletion?: TodoDeletion[] }

export type HistoryState = { status: 'idle' | 'loading' | 'error'; hasMore: boolean; nextBefore: number | null }

type ChatThreadProps = {
  messages: ChatBubble[]
  history: HistoryState
  isSending: boolean
  threadRef: RefObject<HTMLDivElement | null>
  onScroll: (event: UIEvent<HTMLDivElement>) => void
  onLoadOlder: () => void
  renderProposal?: (proposal: GoalProposal) => ReactNode
  renderTodoDeletion?: (todos: TodoDeletion[]) => ReactNode
  /** Under the last message. */
  footer?: ReactNode
}

function Face() {
  return <BuddyFace size={FACE_SIZE} isAsleep={isBuddyAsleep()} />
}

/** The conversation as a messenger draws it: grouped bubbles, time labels, typing dots. */
function ChatThread({ messages, history, isSending, threadRef, onScroll, onLoadOlder, renderProposal, renderTodoDeletion, footer }: ChatThreadProps) {
  const isAtBottomRef = useRef(true)

  // The thread changes height when the card opens or the keyboard comes up: a reader at the end stays there.
  useEffect(() => {
    const thread = threadRef.current
    if (!thread || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (isAtBottomRef.current) thread.scrollTop = thread.scrollHeight
    })
    observer.observe(thread)
    return () => observer.disconnect()
  }, [threadRef])

  return (
    <div
      ref={threadRef}
      className={styles.thread}
      role="log"
      aria-live="polite"
      aria-label="Buddy conversation"
      tabIndex={0}
      onScroll={(event) => {
        const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
        isAtBottomRef.current = scrollHeight - scrollTop - clientHeight < 2
        onScroll(event)
      }}
    >
      <div className={styles.rows}>
        {history.status === 'loading' && (
          <p className={styles.note} role="status">Loading earlier messages…</p>
        )}
        {history.status === 'error' && (
          <p className={styles.note} role="status">Couldn&apos;t load earlier messages.</p>
        )}
        {history.status !== 'loading' && history.hasMore && (
          <button type="button" className={styles.more} onClick={onLoadOlder}>
            Show earlier messages
          </button>
        )}
        {groupMessages(messages, new Date()).map((row) => {
          if (row.kind === 'time') {
            return <p key={row.key} className={styles.time}>{row.label}</p>
          }
          const { item, isFirst, isLast } = row
          const isMine = item.role === 'user'
          return (
            <div key={item.id} className={styles.message} data-side={item.role} data-first={isFirst || undefined} data-last={isLast || undefined}>
              <div className={styles.line}>
                {isMine ? null : <span className={styles.face}>{isLast ? <Face /> : null}</span>}
                <span className="visually-hidden">{isMine ? 'You: ' : 'Buddy: '}</span>
                {isMine && item.text === THUMBS_UP ? (
                  <div className={styles.like} role="img" aria-label="You sent a thumbs up">
                    <ThumbIcon size={44} />
                  </div>
                ) : (
                  <div className={styles.bubble} data-error={item.isError || undefined}>
                    <ReactMarkdown>{item.isError ? `Error: ${item.text}` : item.text}</ReactMarkdown>
                  </div>
                )}
              </div>
              <div className={styles.cards}>
                {item.goalProposal && renderProposal ? renderProposal(item.goalProposal) : null}
                {item.todoDeletion?.length && renderTodoDeletion ? renderTodoDeletion(item.todoDeletion) : null}
              </div>
            </div>
          )
        })}
        {footer}
        {isSending && (
          <div className={styles.typing} role="status" aria-label="Buddy is typing">
            <Face />
            <span className={styles.dots}>
              <span />
              <span />
              <span />
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export default ChatThread
