import type { FormEvent, MouseEvent, RefObject } from 'react'
import { SendIcon, SmileIcon, ThumbIcon } from '../../../components/icons/index.ts'
import { THUMBS_UP } from './ChatThread.tsx'
import styles from './ChatComposer.module.css'

const SMILE = '🙂'
const MAX_LENGTH = 2000

type ChatComposerProps = {
  value: string
  onChange: (value: string) => void
  onSend: (message: string) => void
  isSending: boolean
  inputRef: RefObject<HTMLInputElement | null>
}

/** A button that doesn't take focus from the field, so a phone's keyboard stays up. */
const keepFocus = (event: MouseEvent) => event.preventDefault()

/** The message field with a smile button, and a thumbs-up that becomes Send while there is text. */
function ChatComposer({ value, onChange, onSend, isSending, inputRef }: ChatComposerProps) {
  const draft = value.trim()

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    // Enter on an empty field must not send a thumbs-up by accident.
    if (draft) onSend(draft)
    else inputRef.current?.focus()
  }

  const addSmile = () => {
    const input = inputRef.current
    if (!input || value.length + SMILE.length > MAX_LENGTH) return
    input.setRangeText(SMILE, input.selectionStart ?? value.length, input.selectionEnd ?? value.length, 'end')
    onChange(input.value)
    input.focus()
  }

  return (
    <form className={styles.composer} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <input
          ref={inputRef}
          type="text"
          className={styles.input}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label="Message Buddy"
          placeholder="Message"
          maxLength={MAX_LENGTH}
          readOnly={isSending}
          aria-busy={isSending}
        />
        <button type="button" className={styles.button} aria-label="Add a smile" disabled={isSending} onMouseDown={keepFocus} onClick={addSmile}>
          <SmileIcon size={22} />
        </button>
      </div>
      <button
        type={draft ? 'submit' : 'button'}
        className={styles.button}
        aria-label={draft ? 'Send message' : 'Send a thumbs up'}
        disabled={isSending}
        onMouseDown={keepFocus}
        onClick={draft ? undefined : () => onSend(THUMBS_UP)}
      >
        {draft ? <SendIcon size={24} /> : <ThumbIcon size={24} />}
      </button>
    </form>
  )
}

export default ChatComposer
