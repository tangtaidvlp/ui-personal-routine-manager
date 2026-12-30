import { useState, type FormEvent } from 'react'
import type { AuthMode } from '../types/auth.ts'
import type { RegisterResponse } from '../api/auth.ts'
import Spinner from '../components/Spinner.tsx'
import VerifyEmailForm from '../components/VerifyEmailForm.tsx'
import { ApiError } from '../../../lib/api.ts'
import ThemeControl from '../../../components/ThemeControl.tsx'
import { MilosLogo } from '../../../components/icons/index.ts'
import styles from './AuthPage.module.css'

type AuthPageProps = {
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (email: string, password: string, username: string) => Promise<RegisterResponse>
  onVerifyEmail: (email: string, password: string, code: string) => Promise<void>
  onSendCode: (email: string, password: string) => Promise<void>
}

/** The account waiting for its code. The password stays in memory only. */
type Verification = { email: string; password: string; isCodeJustSent: boolean }

function AuthPage({ onSignIn, onSignUp, onVerifyEmail, onSendCode }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('signin')
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [isRegistering, setIsRegistering] = useState(false)
  const [signInEmail, setSignInEmail] = useState('')
  const [signInPassword, setSignInPassword] = useState('')
  const [signUpFullName, setSignUpFullName] = useState('')
  const [signUpEmail, setSignUpEmail] = useState('')
  const [signUpPassword, setSignUpPassword] = useState('')
  const [signInError, setSignInError] = useState<string | null>(null)
  const [signUpError, setSignUpError] = useState<string | null>(null)
  const [verification, setVerification] = useState<Verification | null>(null)

  const onModeChange = (nextMode: AuthMode) => {
    if (isLoggingIn || isRegistering) {
      return
    }

    setMode(nextMode)
    setSignInError(null)
    setSignUpError(null)
  }

  // "Back to sign in" then finds the email filled in and the password empty.
  const startVerification = (next: Verification) => {
    setMode('signin')
    setSignInEmail(next.email)
    setSignInPassword('')
    setVerification(next)
  }

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsLoggingIn(true)
    setSignInError(null)

    try {
      await onSignIn(signInEmail, signInPassword)
      setSignInEmail('')
      setSignInPassword('')
    } catch (err) {
      // 403: right password, email not verified yet.
      if (err instanceof ApiError && err.status === 403) {
        startVerification({ email: signInEmail, password: signInPassword, isCodeJustSent: false })
        return
      }
      setSignInError(err instanceof Error ? err.message : String(err))
    } finally {
      setIsLoggingIn(false)
    }
  }

  const handleSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsRegistering(true)
    setSignUpError(null)

    try {
      await onSignUp(signUpEmail, signUpPassword, signUpFullName)
      setSignUpFullName('')
      setSignUpEmail('')
      setSignUpPassword('')
      startVerification({ email: signUpEmail, password: signUpPassword, isCodeJustSent: true })
    } catch (err) {
      setSignUpError(err instanceof Error ? err.message : String(err))
    } finally {
      setIsRegistering(false)
    }
  }

  const isBusy = isLoggingIn || isRegistering

  return (
    <div className={styles.page}>
      <div className={styles.theme}>
        <ThemeControl variant="compact" />
      </div>

      <main className={styles.panel}>
        <div className={styles.brand}>
          <MilosLogo size={56} />
          <h1 className={styles.name}>Milos</h1>
        </div>

        {verification ? (
          <VerifyEmailForm
            email={verification.email}
            isCodeJustSent={verification.isCodeJustSent}
            onVerify={(code) => onVerifyEmail(verification.email, verification.password, code)}
            onSendCode={() => onSendCode(verification.email, verification.password)}
            onBack={() => setVerification(null)}
          />
        ) : (
          <>
            <div className={`ui-segmented ${styles.modes}`} role="group" aria-label="Account">
              <button type="button" className="ui-segmented-btn" aria-pressed={mode === 'signin'} onClick={() => onModeChange('signin')} disabled={isBusy}>
                Sign in
              </button>
              <button type="button" className="ui-segmented-btn" aria-pressed={mode === 'signup'} onClick={() => onModeChange('signup')} disabled={isBusy}>
                Sign up
              </button>
            </div>

            {mode === 'signin' ? (
              <form className={styles.form} aria-label="Sign in" onSubmit={handleSignIn}>
                {signInError && (
                  <div className="alert alert-error" role="alert">
                    <span>{signInError}</span>
                  </div>
                )}
                <input
                  className={styles.field}
                  type="email"
                  name="email"
                  autoComplete="email"
                  aria-label="Email Address"
                  placeholder="Email Address"
                  required
                  disabled={isLoggingIn}
                  value={signInEmail}
                  onChange={(event) => setSignInEmail(event.target.value)}
                />
                <input
                  className={styles.field}
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  aria-label="Password"
                  placeholder="Password"
                  required
                  disabled={isLoggingIn}
                  value={signInPassword}
                  onChange={(event) => setSignInPassword(event.target.value)}
                />
                <button type="submit" className={`ui-btn ui-btn-primary ${styles.submit}`} disabled={isLoggingIn}>
                  {isLoggingIn ? (
                    <>
                      <Spinner />
                      Signing In...
                    </>
                  ) : (
                    'Sign In'
                  )}
                </button>
              </form>
            ) : (
              <form className={styles.form} aria-label="Sign up" onSubmit={handleSignUp}>
                {signUpError && (
                  <div className="alert alert-error" role="alert">
                    <span>{signUpError}</span>
                  </div>
                )}
                <input
                  className={styles.field}
                  type="text"
                  name="name"
                  autoComplete="name"
                  aria-label="Full Name"
                  placeholder="Full Name"
                  disabled={isRegistering}
                  value={signUpFullName}
                  onChange={(event) => setSignUpFullName(event.target.value)}
                />
                <input
                  className={styles.field}
                  type="email"
                  name="email"
                  autoComplete="email"
                  aria-label="Email Address"
                  placeholder="Email Address"
                  required
                  disabled={isRegistering}
                  value={signUpEmail}
                  onChange={(event) => setSignUpEmail(event.target.value)}
                />
                <input
                  className={styles.field}
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  aria-label="Create Password"
                  placeholder="Create Password"
                  required
                  disabled={isRegistering}
                  value={signUpPassword}
                  onChange={(event) => setSignUpPassword(event.target.value)}
                />
                <button type="submit" className={`ui-btn ui-btn-primary ${styles.submit}`} disabled={isRegistering}>
                  {isRegistering ? (
                    <>
                      <Spinner />
                      Creating Account...
                    </>
                  ) : (
                    'Create Account'
                  )}
                </button>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default AuthPage
