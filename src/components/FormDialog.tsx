import { useId, type ReactNode } from 'react'
import ModalDialog from './ModalDialog.tsx'
import { XIcon } from './icons/index.ts'
import styles from './FormDialog.module.css'

type FormDialogProps = {
  isOpen: boolean
  onClose: () => void
  title: string
  /** The buttons, at the bottom. */
  footer: ReactNode
  children: ReactNode
  /** Makes the dialog a form: Enter and the submit button call it. */
  onSubmit?: () => void
  /** Why the last action failed; shown above the buttons. */
  error?: string | null
  /** While true the dialog can't be closed. */
  isBusy?: boolean
  role?: 'alertdialog'
  describedBy?: string
}

/** The one dialog frame: title and X, a middle that scrolls, fixed buttons. Centred on web, a floating card on phone. */
function FormDialog({ isOpen, onClose, title, footer, children, onSubmit, error, isBusy = false, role, describedBy }: FormDialogProps) {
  const titleId = useId()
  const close = () => {
    if (!isBusy) onClose()
  }

  const content = (
    <>
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>{title}</h2>
        <button type="button" className={styles.close} onClick={close} disabled={isBusy} aria-label="Close">
          <XIcon size={20} />
        </button>
      </div>
      <div className={styles.body}>{children}</div>
      <div className={styles.footer}>
        {error ? <p className={styles.error} role="alert">{error}</p> : null}
        <div className={styles.actions}>{footer}</div>
      </div>
    </>
  )

  return (
    <ModalDialog isOpen={isOpen} onClose={close} labelledBy={titleId} describedBy={describedBy} role={role} className={styles.dialog} keepsOpenWhileTyping>
      {onSubmit ? (
        // noValidate: the caller checks every field and says what is wrong in its own words.
        <form
          className={styles.frame}
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
        >
          {content}
        </form>
      ) : (
        <div className={styles.frame}>{content}</div>
      )}
    </ModalDialog>
  )
}

export default FormDialog
