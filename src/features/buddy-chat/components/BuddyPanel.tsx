import { useEffect, useRef } from 'react'
import { BuddyIcon, PanelRightIcon, XIcon } from '../../../components/icons/index.ts'
import { goalProposalRenderer } from '../../personal-target/components/renderGoalProposal.tsx'
import { todoDeletionRenderer } from '../../todo/components/renderTodoDeletion.tsx'
import { publishBuddyChanges } from '../utils/buddyChanges.ts'
import BuddyChat from './BuddyChat.tsx'
import styles from './BuddyPanel.module.css'

const GREETING = 'Hi! I can see the page you are on. Ask me to add, move or check off tasks, or help with your goals.'
const renderProposal = goalProposalRenderer(() => publishBuddyChanges([{ scope: 'GOALS' }]))
const renderTodoDeletion = todoDeletionRenderer()

type BuddyPanelProps = {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The panel was opened by Buddy's morning check-in, not by the user (F023). */
  auto?: boolean
  /** Phone width: the page behind is inert, so focus must move into the panel. */
  isMobile?: boolean
}

/**
 * The one Buddy chat of the app (F022), in the shell on every page. Open on load on wide screens, closed on phones; the chat mounts on the
 * first open and stays mounted, so the thread, unsent text and scroll position survive close and navigation.
 */
function BuddyPanel({ userId, open, onOpenChange, auto = false, isMobile = false }: BuddyPanelProps) {
  const panelRef = useRef<HTMLElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const openingRef = useRef({ auto, isMobile })
  openingRef.current = { auto, isMobile }
  const everOpened = useRef(open)
  const wasOpen = useRef(open)
  const savedScroll = useRef(0)
  if (open) everOpened.current = true

  const thread = () => panelRef.current?.querySelector<HTMLElement>('[role="log"]') ?? null

  const close = () => {
    // A hidden thread forgets its scroll position, so keep it for the next open.
    savedScroll.current = thread()?.scrollTop ?? 0
    onOpenChange(false)
  }

  useEffect(() => {
    if (open && !wasOpen.current) {
      const log = thread()
      if (log) log.scrollTop = savedScroll.current
      // An automatic open never steals focus from the page; on a phone the page is inert, so focus goes to Close.
      if (!openingRef.current.auto) inputRef.current?.focus()
      else if (openingRef.current.isMobile) closeRef.current?.focus()
    } else if (!open && wasOpen.current) {
      launcherRef.current?.focus()
    }
    wasOpen.current = open
  }, [open])

  return (
    <>
      {open ? null : (
        <button
          ref={launcherRef}
          type="button"
          className={styles.launcher}
          aria-expanded={false}
          aria-controls="buddy-panel"
          onClick={() => onOpenChange(true)}
        >
          <BuddyIcon size={26} />
          <span>Open Buddy</span>
        </button>
      )}
      <aside
        id="buddy-panel"
        ref={panelRef}
        className={styles.panel}
        aria-label="Buddy"
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close()
        }}
      >
        <div className="ob-buddy-head">
          <div className="ob-buddy-icon">
            <BuddyIcon size={24} />
          </div>
          <p className="ob-buddy-title">Buddy</p>
          {isMobile ? (
            <button ref={closeRef} type="button" className={`ui-icon-btn is-plain ${styles.close}`} aria-label="Close Buddy" onClick={close}>
              <XIcon size={18} />
            </button>
          ) : (
            <button
              type="button"
              className={`ui-icon-btn is-plain ${styles.close}`}
              aria-label="Hide Buddy"
              title="Hide Buddy"
              aria-expanded={true}
              aria-controls="buddy-panel"
              onClick={close}
            >
              <PanelRightIcon size={18} />
            </button>
          )}
        </div>
        {everOpened.current ? (
          <BuddyChat userId={userId} greeting={GREETING} renderProposal={renderProposal} renderTodoDeletion={renderTodoDeletion} inputRef={inputRef} />
        ) : null}
      </aside>
    </>
  )
}

export default BuddyPanel
