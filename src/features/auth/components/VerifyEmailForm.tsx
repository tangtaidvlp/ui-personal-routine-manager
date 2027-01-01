import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type SyntheticEvent } from 'react'
import Spinner from './Spinner.tsx'
import authStyles from '../pages/AuthPage.module.css'
import styles from './VerifyEmailForm.module.css'

type VerifyEmailFormProps = {
  /** Names the form and its button. */
  name: 'Verify email' | 'Verify code'
  email: string
  textBefore: string
  textAfter?: string
  sentMessage: string
  /** True when a code went out just before this step opened: a new one must wait. */
  isCodeJustSent: boolean
  onVerify: (code: string) => Promise<void>
  onSendCode: () => Promise<void>
  onBack: () => void
}

const CODE_LENGTH = 6
/** The server sends one code a minute (`EmailedCodeRules`). */
const RESEND_WAIT_MS = 60_000

const toCode = (text: string) => text.replace(/\D/g, '').slice(0, CODE_LENGTH)

/** The emailed-code step of email verification (F043) and password reset (F047). */
function VerifyEmailForm({ name, email, textBefore, textAfter, sentMessage, isCodeJustSent, onVerify, onSendCode, onBack }: VerifyEmailFormProps) {
  const [code, setCode] = useState('')
  const [pendingAction, setPendingAction] = useState<'verify' | 'send' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hasSentNewCode, setHasSentNewCode] = useState(false)
  const [resendAt, setResendAt] = useState(() => (isCodeJustSent ? Date.now() + RESEND_WAIT_MS : 0))
  const [now, setNow] = useState(() => Date.now())
  const resendSeconds = Math.max(0, Math.ceil((resendAt - now) / 1000))
  const isWaiting = resendSeconds > 0
  const codeInput = useRef<HTMLInputElement>(null)
  const isBusy = pendingAction !== null

  // Reads the clock instead of counting ticks: a phone pauses timers while the user is in the mail app.
  useEffect(() => {
    if (!isWaiting) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [isWaiting])

  const run = async (action: 'verify' | 'send', request: () => Promise<void>) => {
    setPendingAction(action)
    setError(null)
    setHasSentNewCode(false)
    try {
      await request()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setPendingAction(null)
      // A disabled button drops focus; put it back where the next code goes.
      codeInput.current?.focus()
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (code.length < CODE_LENGTH) {
      setError(`Enter all ${CODE_LENGTH} digits.`)
      setHasSentNewCode(false)
      codeInput.current?.focus()
      return
    }
    void run('verify', () => onVerify(code))
  }

  const changeCode = (text: string) => {
    setCode(toCode(text))
    setError(null)
  }

  const handleSendCode = () =>
    void run('send', async () => {
      await onSendCode()
      setCode('')
      setHasSentNewCode(true)
      setNow(Date.now())
      setResendAt(Date.now() + RESEND_WAIT_MS)
    })

  // A paste is the whole code: it replaces what is there instead of adding to it.
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    if (!isBusy) changeCode(event.clipboardData.getData('text'))
  }

  // The caret is invisible, so it stays at the end: typing and Backspace act on the last box. Select-all still works.
  const keepCaretAtEnd = (event: SyntheticEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    if (input.selectionStart !== input.selectionEnd) return
    input.setSelectionRange(input.value.length, input.value.length)
  }

  return (
    <form aria-label={name} noValidate onSubmit={handleSubmit}>
      <h1 className={authStyles.title}>Check your email</h1>
      <p className={authStyles.subtitle}>
        {textBefore}
        <span className={styles.email}>{email}</span>
        {textAfter}
      </p>
      <div className={styles.code}>
        {Array.from({ length: CODE_LENGTH }, (_, index) => (
          <span key={index} className={styles.box} data-next={index === Math.min(code.length, CODE_LENGTH - 1) || undefined} aria-hidden="true">
            {code[index]}
          </span>
        ))}
        <input
          ref={codeInput}
          className={styles.input}
          type="text"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="6-digit code"
          autoFocus
          readOnly={isBusy}
          value={code}
          onChange={(event) => changeCode(event.target.value)}
          onPaste={handlePaste}
          onSelect={keepCaretAtEnd}
        />
      </div>
      {error && (
        <p className={authStyles.error} role="alert">
          {error}
        </p>
      )}
      {/* Always mounted, so screen readers announce the message when it arrives. */}
      <div role="status">{hasSentNewCode && <p className={styles.sent}>{sentMessage}</p>}</div>
      <button type="submit" className={`ui-btn ui-btn-primary ${authStyles.submit}`} disabled={isBusy}>
        {pendingAction === 'verify' ? (
          <>
            <Spinner />
            Verifying...
          </>
        ) : (
          name
        )}
      </button>
      <p className={authStyles.line}>
        Didn't get it?{' '}
        <button type="button" className={authStyles.link} onClick={handleSendCode} disabled={isBusy || isWaiting}>
          {pendingAction === 'send' ? (
            <>
              <Spinner />
              Sending...
            </>
          ) : isWaiting ? (
            `Send a new code (${resendSeconds}s)`
          ) : (
            'Send a new code'
          )}
        </button>
      </p>
      <p className={authStyles.line}>
        <button type="button" className={authStyles.link} onClick={onBack} disabled={isBusy}>
          Back to sign in
        </button>
      </p>
    </form>
  )
}

export default VerifyEmailForm
