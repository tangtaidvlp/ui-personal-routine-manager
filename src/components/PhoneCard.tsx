import { useEffect, useRef, type ReactNode } from 'react'
import { useKeyboardInset } from '../hooks/useKeyboardInset.ts'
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

/**
 * A card floating at the bottom of a phone screen over a dark layer: a native modal dialog, so the browser
 * traps focus and makes the page inert. Tapping the dark layer or Escape closes it; focus returns to the opener.
 */
function PhoneCard({ isOpen, onClose, label, children, id, keepMounted = false, isTall = false }: PhoneCardProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useKeyboardInset(isOpen)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    return () => {
      dialog.close()
      opener?.focus()
    }
  }, [isOpen])

  if (!isOpen && !keepMounted) return null

  return (
    <dialog
      ref={dialogRef}
      id={id}
      className={styles.card}
      data-tall={isTall || undefined}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The content fills the dialog, so a click on the dialog itself is a click on the dark layer.
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      {isTall ? <div className={styles.grabBar} aria-hidden="true" /> : null}
      <div className={styles.content}>{children}</div>
    </dialog>
  )
}

export default PhoneCard
