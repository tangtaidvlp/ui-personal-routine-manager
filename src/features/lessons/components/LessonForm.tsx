import { useId, useState, useTransition, type KeyboardEvent } from 'react'
import EditDialog from '../../../components/EditDialog.tsx'
import { MOBILE_QUERY } from '../../../components/layout/useSidebar.ts'
import { useMediaQuery } from '../../../hooks/useMediaQuery.ts'
import { ApiError } from '../../../lib/api.ts'
import { LESSON_TEXT_MAX, validateLessonText } from '../utils/lessonRules.ts'
import styles from './LessonForm.module.css'

/** The remaining characters show from this length. */
const COUNT_FROM = 900

type LessonFormProps = {
  /** The lesson text being edited; absent for a new lesson. */
  initialText?: string
  /** Saves the trimmed text; throws (ApiError) when the server refuses. */
  onSave: (text: string) => Promise<void>
  onClose: () => void
  /** Only for a lesson that exists; rejects when it couldn't be deleted. */
  onDelete?: () => Promise<void>
}

/** Add/edit dialog for one lesson. A refused save keeps what the user typed and shows the message. */
function LessonForm({ initialText, onSave, onClose, onDelete }: LessonFormProps) {
  const countId = useId()
  const isPhone = useMediaQuery(MOBILE_QUERY)
  const [text, setText] = useState(initialText ?? '')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()
  const hasCount = text.length >= COUNT_FROM

  const handleSave = () => {
    const result = validateLessonText(text)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setError(null)
    startSaving(async () => {
      try {
        await onSave(result.text)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Couldn't save the lesson. Please try again.")
      }
    })
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
    // Phone keyboards have no Shift+Enter, so Enter stays a new line there.
    const isNewLine = event.shiftKey || (isPhone && !event.metaKey && !event.ctrlKey)
    if (isNewLine) return
    event.preventDefault()
    if (!isSaving) event.currentTarget.form?.requestSubmit()
  }

  return (
    <EditDialog
      title={initialText === undefined ? 'Write a lesson' : 'Edit lesson'}
      onClose={onClose}
      onSave={handleSave}
      isSaving={isSaving}
      error={error}
      deletion={onDelete ? { message: 'Delete this lesson?', failureMessage: "Couldn't delete the lesson. Please try again.", onDelete } : undefined}
    >
      <div className={styles.field}>
        <textarea
          className={styles.textarea}
          aria-label="Lesson"
          aria-describedby={hasCount ? countId : undefined}
          data-autofocus
          value={text}
          rows={4}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="For example: I focus best when I plan the night before"
        />
        {hasCount ? (
          <span id={countId} className={styles.count}>
            {LESSON_TEXT_MAX - text.length} left
          </span>
        ) : null}
      </div>
    </EditDialog>
  )
}

export default LessonForm
