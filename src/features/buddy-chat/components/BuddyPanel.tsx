import { useEffect, useRef } from 'react'
import { SparkIcon, XIcon } from '../../../components/icons/index.ts'
import { goalProposalRenderer } from '../../personal-target/components/renderGoalProposal.tsx'
import { publishBuddyChanges } from '../utils/buddyChanges.ts'
import BuddyChat from './BuddyChat.tsx'
import styles from './BuddyPanel.module.css'

const GREETING = 'Hi! I can see the page you are on. Ask me to add, move or check off tasks, or help with your goals.'
const renderProposal = goalProposalRenderer(() => publishBuddyChanges([{ scope: 'GOALS' }]))

type BuddyPanelProps = {
  userId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * The one Buddy chat of the app (F022), in the shell on every page. Closed on load; the chat mounts on the
 * first open and stays mounted, so the thread, unsent text and scroll position survive close and navigation.
 */
function BuddyPanel({ userId, open, onOpenChange }: BuddyPanelProps) {
  const panelRef = useRef<HTMLElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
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
      inputRef.current?.focus()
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
          <SparkIcon size={18} />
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
            <SparkIcon size={16} />
          </div>
          <p className="ob-buddy-title">Buddy</p>
          <button type="button" className={`ui-icon-btn is-plain ${styles.close}`} aria-label="Close Buddy" onClick={close}>
            <XIcon size={18} />
          </button>
        </div>
        {everOpened.current ? (
          <BuddyChat userId={userId} greeting={GREETING} renderProposal={renderProposal} inputRef={inputRef} />
        ) : null}
      </aside>
    </>
  )
}

export default BuddyPanel
