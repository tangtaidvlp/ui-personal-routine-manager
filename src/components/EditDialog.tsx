import { useState, useTransition, type ReactNode } from 'react'
import { ApiError } from '../lib/api.ts'
import ConfirmDialog from './ConfirmDialog.tsx'
import FormDialog from './FormDialog.tsx'
import styles from './EditDialog.module.css'

type EditDialogProps = {
  title: string
  onClose: () => void
  onSave: () => void
  isSaving: boolean
  /** Save button text while saving. */
  savingLabel?: string
  /** Why the save was refused. */
  error: string | null
  /** Only for an item that exists. `onDelete` rejects when it couldn't delete; `failureMessage` is for errors without one. */
  deletion?: { message: string; failureMessage: string; onDelete: () => Promise<void> }
  children: ReactNode
}

/**
 * The add/edit form of one item: Delete (asks first) at the left, Cancel and Save. On phones Save fills the
 * width, the X cancels and Delete sits below. Mounted only while open.
 */
function EditDialog({ title, onClose, onSave, isSaving, savingLabel = 'Saving…', error, deletion, children }: EditDialogProps) {
  const [isConfirming, setIsConfirming] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, startDeleting] = useTransition()

  const handleSave = () => {
    setDeleteError(null)
    onSave()
  }

  const handleDelete = () => {
    if (!deletion) return
    startDeleting(async () => {
      try {
        await deletion.onDelete()
      } catch (err) {
        setDeleteError(err instanceof ApiError ? err.message : deletion.failureMessage)
      }
      setIsConfirming(false)
    })
  }

  return (
    <>
      <FormDialog
        isOpen
        onClose={onClose}
        title={title}
        onSubmit={handleSave}
        error={error ?? deleteError}
        isBusy={isSaving}
        footer={
          <>
            {deletion ? (
              <button type="button" className={`ui-btn ui-btn-danger-text ${styles.delete}`} onClick={() => setIsConfirming(true)} disabled={isSaving}>
                Delete
              </button>
            ) : null}
            <button type="button" className={`ui-btn ${styles.cancel}`} onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="ui-btn ui-btn-primary" disabled={isSaving}>
              {isSaving ? savingLabel : 'Save'}
            </button>
          </>
        }
      >
        {children}
      </FormDialog>
      <ConfirmDialog
        isOpen={isConfirming}
        message={deletion?.message ?? ''}
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setIsConfirming(false)}
      />
    </>
  )
}

export default EditDialog
