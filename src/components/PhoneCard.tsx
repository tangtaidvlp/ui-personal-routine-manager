import { useEffect, useRef, type ReactNode } from 'react'
import styles from './PhoneCard.module.css'

type PhoneCardProps = {
  isOpen: boolean
  onClose: () => void
  /** Accessible name of the dialog. */
  label: string
  children: ReactNode
}

/**
 * A card floating at the bottom of a phone screen over a dark layer: a native modal dialog, so the browser
 * traps focus and makes the page inert. Tapping the dark layer or Escape closes it; focus returns to the opener.
 */
function PhoneCard({ isOpen, onClose, label, children }: PhoneCardProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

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

  if (!isOpen) return null

  return (
    <dialog
      ref={dialogRef}
      className={styles.card}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // The content fills the dialog, so a click on the dialog itself is a click on the dark layer.
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className={styles.content}>{children}</div>
    </dialog>
  )
}

export default PhoneCard
