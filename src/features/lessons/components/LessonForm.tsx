import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from 'react'
import { ApiError } from '../../../lib/api.ts'
import { LESSON_TEXT_MAX, validateLessonText } from '../utils/lessonRules.ts'
import styles from './LessonForm.module.css'

type LessonFormProps = {
  /** The lesson text being edited; empty for a new lesson. */
  initialText?: string
  /** Saves the trimmed text; throws (ApiError) when the server refuses. */
  onSave: (text: string) => Promise<void>
  onCancel: () => void
}

/** Add/edit form for one lesson. A refused save keeps what the user typed and shows the message. */
function LessonForm({ initialText = '', onSave, onCancel }: LessonFormProps) {
  const textId = useId()
  const errorId = useId()
  const textRef = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState(initialText)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()

  useEffect(() => {
    textRef.current?.focus()
  }, [])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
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

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <label htmlFor={textId} className={styles.label}>
        Lesson
      </label>
      <textarea
        ref={textRef}
        id={textId}
        className={styles.textarea}
        value={text}
        rows={4}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        onChange={(event) => setText(event.target.value)}
        placeholder="e.g. I focus best when I plan the night before"
      />
      <span className={styles.count}>
        {text.length}/{LESSON_TEXT_MAX}
      </span>
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      <div className={styles.actions}>
        <button type="button" className="ui-btn ui-btn-ghost" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
        <button type="submit" className="ui-btn ui-btn-primary" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  )
}

export default LessonForm
