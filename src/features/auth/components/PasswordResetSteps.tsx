import { useState, type FormEvent } from 'react'
import { changeForgottenPassword, checkPasswordResetCode, requestPasswordReset } from '../api/auth.ts'
import { checkCredentials, checkEmail } from '../utils/authChecks.ts'
import AuthField from './AuthField.tsx'
import Spinner from './Spinner.tsx'
import VerifyEmailForm from './VerifyEmailForm.tsx'
import authStyles from '../pages/AuthPage.module.css'

type PasswordResetStepsProps = {
  initialEmail: string
  onBack: (email: string) => void
  onChanged: (email: string) => void
}

/** Forgotten password (F047): email, emailed code, new password. The key stays in memory only. */
function PasswordResetSteps({ initialEmail, onBack, onChanged }: PasswordResetStepsProps) {
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email')
  const [email, setEmail] = useState(initialEmail)
  const [resetKey, setResetKey] = useState('')
  const [password, setPassword] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (problem: string | null, request: () => Promise<void>) => {
    setError(problem)
    if (problem) return
    setIsBusy(true)
    try {
      await request()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setIsBusy(false)
    }
  }

  const handleEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submit(checkEmail(email), async () => {
      await requestPasswordReset(email.trim())
      setStep('code')
    })
  }

  const handlePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submit(checkCredentials(email, password), async () => {
      await changeForgottenPassword(email.trim(), resetKey, password)
      onChanged(email.trim())
    })
  }

  const startAgain = () => {
    setPassword('')
    setError(null)
    setStep('email')
  }

  if (step === 'code') {
    return (
      <VerifyEmailForm
        name="Verify code"
        email={email.trim()}
        textBefore="If "
        textAfter=" has an account, we sent it a 6-digit code. It works for 5 minutes."
        // The server sends at most one a minute and doesn't say when it skipped one.
        sentMessage="A new code is on its way. You can get one a minute."
        onVerify={async (code) => {
          const { resetKey: key } = await checkPasswordResetCode(email.trim(), code)
          setResetKey(key)
          setStep('password')
        }}
        onSendCode={() => requestPasswordReset(email.trim())}
        onBack={() => onBack(email.trim())}
      />
    )
  }

  const isEmailStep = step === 'email'
  return (
    <form
      key={step}
      aria-label={isEmailStep ? 'Forgot password' : 'New password'}
      noValidate
      onSubmit={isEmailStep ? handleEmail : handlePassword}
    >
      <h1 className={authStyles.title}>{isEmailStep ? 'Forgot your password?' : 'Choose a new password'}</h1>
      <p className={authStyles.subtitle}>
        {isEmailStep ? "We'll email you a code to set a new one." : 'At least 8 characters. Every device will be signed out.'}
      </p>
      {isEmailStep ? (
        <AuthField
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          required
          autoFocus
          disabled={isBusy}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setError(null)
          }}
        />
      ) : (
        <AuthField
          label="New password"
          type="password"
          name="password"
          autoComplete="new-password"
          required
          autoFocus
          disabled={isBusy}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setError(null)
          }}
        />
      )}
      {error && (
        <p className={authStyles.error} role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={`ui-btn ui-btn-primary ${authStyles.submit}`} disabled={isBusy}>
        {isBusy ? (
          <>
            <Spinner />
            {isEmailStep ? 'Sending...' : 'Saving...'}
          </>
        ) : isEmailStep ? (
          'Send code'
        ) : (
          'Change password'
        )}
      </button>
      <p className={authStyles.line}>
        <button type="button" className={authStyles.link} onClick={isEmailStep ? () => onBack(email.trim()) : startAgain} disabled={isBusy}>
          {isEmailStep ? 'Back to sign in' : 'Start again'}
        </button>
      </p>
    </form>
  )
}

export default PasswordResetSteps
