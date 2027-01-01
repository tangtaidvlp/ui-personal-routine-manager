import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { useKeyboardInset } from '../hooks/useKeyboardInset.ts'
import styles from './ModalDialog.module.css'

type ModalDialogProps = {
  isOpen: boolean
  onClose: () => void
  children: ReactNode
  /** Accessible name; or give `labelledBy`. */
  label?: string
  labelledBy?: string
  describedBy?: string
  role?: 'alertdialog'
  id?: string
  className?: string
  /** Keeps the content in the page while closed, so what it holds (drafts, scroll) survives. */
  keepMounted?: boolean
  /** On a phone the first tap outside a focused field only closes the keyboard (forms, rules §12). */
  keepsOpenWhileTyping?: boolean
}

const PHONE_QUERY = '(max-width: 760px)'
/** Controls that bring up the phone keyboard or picker. */
const TYPING_FIELDS = 'input:not([type="checkbox"], [type="radio"], [type="color"]), textarea, select'

/**
 * A native modal dialog, so the browser traps focus and makes the page inert. A card floating at the bottom
 * over a dark layer unless `className` places it elsewhere. Escape or the dark layer closes it, and focus
 * returns to the opener. `[data-autofocus]` gets the focus on open.
 */
function ModalDialog({ isOpen, onClose, children, label, labelledBy, describedBy, role, id, className, keepMounted = false, keepsOpenWhileTyping = false }: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressRef = useRef<'inside' | 'popup' | 'typing' | null>(null)

  useKeyboardInset(isOpen)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => {
      dialog.close()
      opener?.focus()
    }
  }, [isOpen])

  if (!isOpen && !keepMounted) return null

  // The content fills the dialog, so an event on the dialog itself is on the dark layer.
  const handlePointerDown = (event: MouseEvent<HTMLDialogElement>) => {
    const focused = document.activeElement
    const isTyping = focused !== null && event.currentTarget.contains(focused) && focused.matches(TYPING_FIELDS)
    // A press outside an open popup (`data-dialog-popup`) only closes that popup.
    const hasPopup = event.currentTarget.querySelector('[data-dialog-popup]') !== null
    pressRef.current = event.target !== event.currentTarget ? 'inside' : hasPopup ? 'popup' : isTyping ? 'typing' : null
  }

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const press = pressRef.current
    pressRef.current = null
    // A drag that started inside (selecting text) must not close the dialog.
    if (event.target !== event.currentTarget || press === 'inside' || press === 'popup') return
    // Nothing typed is lost: this tap only closes the keyboard.
    if (keepsOpenWhileTyping && press === 'typing' && window.matchMedia?.(PHONE_QUERY).matches) {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      return
    }
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      id={id}
      className={className ? `${styles.dialog} ${className}` : styles.dialog}
      role={role}
      aria-modal={isOpen || undefined}
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      // Handled on keydown too: browsers close a dialog on a second Escape even if `cancel` is prevented.
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing) return
        event.preventDefault()
        onClose()
      }}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      {children}
    </dialog>
  )
}

export default ModalDialog
