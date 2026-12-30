import type { ReactNode } from 'react'
import ModalDialog from './ModalDialog.tsx'
import styles from './PhoneCard.module.css'

type PhoneCardProps = {
  isOpen: boolean
  onClose: () => void
  /** Accessible name of the dialog. */
  label: string
  children: ReactNode
  id?: string
  /** Keeps the content in the page while closed, so what it holds (drafts, scroll) survives. */
  keepMounted?: boolean
  /** A fixed-height card (60% of the screen) with a grab bar, whose content scrolls by itself. */
  isTall?: boolean
}

/** A card floating at the bottom of a phone screen (`ModalDialog` as it comes). */
function PhoneCard({ children, isTall = false, ...dialog }: PhoneCardProps) {
  return (
    <ModalDialog {...dialog} className={isTall ? styles.tall : undefined}>
      {isTall ? <div className={styles.grabBar} aria-hidden="true" /> : null}
      <div className={styles.content}>{children}</div>
    </ModalDialog>
  )
}

export default PhoneCard
