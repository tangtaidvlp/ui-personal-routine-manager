import { useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import Spinner from './Spinner.tsx'
import authStyles from '../pages/AuthPage.module.css'
import styles from './VerifyEmailForm.module.css'

type VerifyEmailFormProps = {
  email: string
  /** True right after sign-up; after a refused sign-in no email was just sent. */
  isCodeJustSent: boolean
  onVerify: (code: string) => Promise<void>
  onSendCode: () => Promise<void>
  onBack: () => void
}

const CODE_LENGTH = 6

const toCode = (text: string) => text.replace(/\D/g, '').slice(0, CODE_LENGTH)

function VerifyEmailForm({ email, isCodeJustSent, onVerify, onSendCode, onBack }: VerifyEmailFormProps) {
  const [code, setCode] = useState('')
  const [pendingAction, setPendingAction] = useState<'verify' | 'send' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hasSentNewCode, setHasSentNewCode] = useState(false)
  const codeInput = useRef<HTMLInputElement>(null)
  const isBusy = pendingAction !== null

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
    void run('verify', () => onVerify(code))
  }

  const handleSendCode = () =>
    void run('send', async () => {
      await onSendCode()
      setCode('')
      setHasSentNewCode(true)
    })

  // maxLength would cut a pasted "123 456" before its spaces are stripped.
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    if (!isBusy) setCode(toCode(event.clipboardData.getData('text')))
  }

  return (
    <form className={authStyles.form} aria-label="Verify email" onSubmit={handleSubmit}>
      <h2 className={styles.heading}>Check your email</h2>
      <p className={styles.text}>
        {isCodeJustSent
          ? `We sent a 6-digit code to ${email}.`
          : `Enter the 6-digit code we sent to ${email}, or ask for a new one.`}
      </p>
      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}
      {/* Always mounted, so screen readers announce the message when it arrives. */}
      <div role="status">
        {hasSentNewCode && <div className={`alert ${styles.sent}`}>We sent a new code to {email}.</div>}
      </div>
      <input
        ref={codeInput}
        className={authStyles.field}
        type="text"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="6-digit code"
        placeholder="6-digit code"
        maxLength={CODE_LENGTH}
        pattern="[0-9]{6}"
        required
        autoFocus
        readOnly={isBusy}
        value={code}
        onChange={(event) => setCode(toCode(event.target.value))}
        onPaste={handlePaste}
      />
      <button type="submit" className={`ui-btn ui-btn-primary ${authStyles.submit}`} disabled={isBusy}>
        {pendingAction === 'verify' ? (
          <>
            <Spinner />
            Verifying...
          </>
        ) : (
          'Verify'
        )}
      </button>
      <button type="button" className={`ui-btn ${styles.secondary}`} onClick={handleSendCode} disabled={isBusy}>
        {pendingAction === 'send' ? (
          <>
            <Spinner />
            Sending...
          </>
        ) : (
          'Send a new code'
        )}
      </button>
      <button type="button" className={`ui-btn ui-btn-ghost ${styles.secondary}`} onClick={onBack} disabled={isBusy}>
        Back to sign in
      </button>
    </form>
  )
}

export default VerifyEmailForm
