import { useId } from 'react'
import FormDialog from './FormDialog.tsx'
import styles from './ConfirmDialog.module.css'

type ConfirmDialogProps = {
  isOpen: boolean
  message: string
  confirmLabel?: string
  isLoading?: boolean
  /** Confirm button text while `isLoading`. */
  loadingLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

function ConfirmDialog({
  isOpen,
  message,
  confirmLabel = 'Delete',
  isLoading = false,
  loadingLabel = 'Deleting...',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const messageId = useId()

  return (
    <FormDialog
      isOpen={isOpen}
      onClose={onCancel}
      title="Confirm"
      role="alertdialog"
      describedBy={messageId}
      isBusy={isLoading}
      footer={
        <>
          <button type="button" className="ui-btn" data-autofocus onClick={onCancel} disabled={isLoading}>
            Cancel
          </button>
          <button type="button" className={`ui-btn ui-btn-primary ${styles.danger}`} onClick={onConfirm} disabled={isLoading}>
            {isLoading ? loadingLabel : confirmLabel}
          </button>
        </>
      }
    >
      <p id={messageId} className={styles.message}>{message}</p>
    </FormDialog>
  )
}

export default ConfirmDialog
