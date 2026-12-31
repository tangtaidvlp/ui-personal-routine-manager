import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDownIcon, PanelRightIcon } from '../../../components/icons/index.ts'
import PhoneCard from '../../../components/PhoneCard.tsx'
import { goalProposalRenderer } from '../../personal-target/components/renderGoalProposal.tsx'
import { todoDeletionRenderer } from '../../todo/components/renderTodoDeletion.tsx'
import { publishBuddyChanges } from '../utils/buddyChanges.ts'
import BuddyChat from './BuddyChat.tsx'
import BuddyHeader from './BuddyHeader.tsx'
import styles from './BuddyPanel.module.css'

const GREETING = "Hey! I can see the page you're on. Want me to add, move or tick something off?"
const renderProposal = goalProposalRenderer(() => publishBuddyChanges([{ scope: 'GOALS' }]))
const renderTodoDeletion = todoDeletionRenderer()

type BuddyPanelProps = {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The panel was opened by Buddy's morning check-in, not by the user (F023). */
  auto?: boolean
  /** Phone width: a card over the page, so focus must move into it. */
  isMobile?: boolean
  /** The control that opens the panel (rendered by the shell); it gets focus back on close. */
  launcherRef: RefObject<HTMLButtonElement | null>
}

/** A box outside React's tree: the chat renders into it, so moving it between frames never remounts the chat. */
function createChatHost(): HTMLDivElement {
  const host = document.createElement('div')
  host.style.display = 'contents'
  return host
}

const findThread = (host: HTMLElement) => host.querySelector<HTMLElement>('[role="log"]')

/**
 * The one Buddy chat of the app (F022), in the shell on every page: a side panel on wide screens (open on load),
 * a floating card on phones (closed on load). The chat mounts on the first open and stays mounted, so the thread,
 * unsent text and scroll position survive close, navigation and a change of screen width.
 */
function BuddyPanel({ userId, open, onOpenChange, auto = false, isMobile = false, launcherRef }: BuddyPanelProps) {
  const [chatHost] = useState(createChatHost)
  const chatSlotRef = useCallback((slot: HTMLDivElement | null) => void slot?.appendChild(chatHost), [chatHost])
  const inputRef = useRef<HTMLInputElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const openingRef = useRef({ auto, isMobile })
  openingRef.current = { auto, isMobile }
  const everOpened = useRef(open)
  const wasOpen = useRef(open)
  const savedScroll = useRef(0)
  if (open) everOpened.current = true

  const close = () => {
    // A hidden thread forgets its scroll position, so keep it for the next open.
    savedScroll.current = findThread(chatHost)?.scrollTop ?? 0
    onOpenChange(false)
  }

  useEffect(() => {
    if (open && !wasOpen.current) {
      const log = findThread(chatHost)
      if (log) log.scrollTop = savedScroll.current
      // An automatic open never steals focus from the page; on a phone the page is inert, so focus goes to Close.
      if (!openingRef.current.auto) inputRef.current?.focus()
      else if (openingRef.current.isMobile) closeRef.current?.focus()
    } else if (!open && wasOpen.current) {
      launcherRef.current?.focus()
    }
    wasOpen.current = open
  }, [open, launcherRef, chatHost])

  const chatSlot = <div ref={chatSlotRef} style={{ display: 'contents' }} />

  return (
    <div
      style={{ display: 'contents' }}
      onKeyDown={(event) => {
        // The phone card closes on Escape by itself.
        if (event.key === 'Escape' && !isMobile) close()
      }}
    >
      {isMobile ? (
        <PhoneCard id="buddy-panel" label="Buddy" isOpen={open} onClose={close} keepMounted isTall>
          <BuddyHeader>
            <button ref={closeRef} type="button" className={`ui-icon-btn is-plain ${styles.button}`} aria-label="Close Buddy" onClick={close}>
              <ChevronDownIcon size={22} />
            </button>
          </BuddyHeader>
          {chatSlot}
        </PhoneCard>
      ) : (
        <aside id="buddy-panel" className={styles.panel} aria-label="Buddy" hidden={!open}>
          <BuddyHeader>
            <button
              type="button"
              className={`ui-icon-btn is-plain ${styles.button}`}
              aria-label="Hide Buddy"
              title="Hide Buddy"
              aria-expanded={true}
              aria-controls="buddy-panel"
              onClick={close}
            >
              <PanelRightIcon size={20} />
            </button>
          </BuddyHeader>
          {chatSlot}
        </aside>
      )}
      {everOpened.current
        ? createPortal(
            <BuddyChat userId={userId} greeting={[GREETING]} renderProposal={renderProposal} renderTodoDeletion={renderTodoDeletion} inputRef={inputRef} />,
            chatHost,
          )
        : null}
    </div>
  )
}

export default BuddyPanel
