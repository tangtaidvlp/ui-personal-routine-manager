import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { AuthMode } from '../types/auth.ts'
import type { RegisterResponse } from '../api/auth.ts'
import AboutPanel from '../components/AboutPanel.tsx'
import AuthField from '../components/AuthField.tsx'
import PasswordResetSteps from '../components/PasswordResetSteps.tsx'
import Spinner from '../components/Spinner.tsx'
import VerifyEmailForm from '../components/VerifyEmailForm.tsx'
import { checkCredentials } from '../utils/authChecks.ts'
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
  const [isResettingPassword, setIsResettingPassword] = useState(false)
  const [isPasswordChanged, setIsPasswordChanged] = useState(false)

  const onModeChange = (nextMode: AuthMode) => {
    if (isLoggingIn || isRegistering) {
      return
    }

    setMode(nextMode)
    setIsPasswordChanged(false)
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

  const endPasswordReset = (email: string, isChanged: boolean) => {
    setSignInEmail(email)
    setSignInPassword('')
    setSignInError(null)
    setIsPasswordChanged(isChanged)
    setIsResettingPassword(false)
  }

  // What was wrong with a form no longer applies once one of its fields changes.
  const edit = (setValue: (value: string) => void, setError: (error: null) => void) => (event: ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value)
    setError(null)
  }

  const handleSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const problem = checkCredentials(signInEmail, signInPassword)
    setSignInError(problem)
    if (problem) return
    setIsLoggingIn(true)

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
    const problem = checkCredentials(signUpEmail, signUpPassword)
    setSignUpError(problem)
    if (problem) return
    setIsRegistering(true)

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
  const isSignIn = mode === 'signin'

  return (
    <div className={styles.page}>
      <div className={styles.column}>
        <header className={styles.topBar}>
          <div className={styles.brand}>
            <MilosLogo size={108} />
            <span className={styles.name}>
              <span>Mil</span>os
            </span>
          </div>
          <div className={styles.theme}>
            <ThemeControl variant="compact" />
          </div>
        </header>

        <main className={styles.content}>
          <div className={styles.body}>
            {verification ? (
              <VerifyEmailForm
                name="Verify email"
                email={verification.email}
                textBefore={verification.isCodeJustSent ? 'We sent a 6-digit code to ' : 'Enter the 6-digit code we sent to '}
                textAfter={verification.isCodeJustSent ? undefined : ', or ask for a new one.'}
                sentMessage="We sent a new code."
                isCodeJustSent={verification.isCodeJustSent}
                onVerify={(code) => onVerifyEmail(verification.email, verification.password, code)}
                onSendCode={() => onSendCode(verification.email, verification.password)}
                onBack={() => setVerification(null)}
              />
            ) : isResettingPassword ? (
              <PasswordResetSteps
                initialEmail={signInEmail}
                onBack={(email) => endPasswordReset(email, false)}
                onChanged={(email) => endPasswordReset(email, true)}
              />
            ) : (
              <>
                <h1 className={styles.title}>{isSignIn ? 'Good to see you!' : 'Create your account'}</h1>
                <p className={styles.subtitle} role={isPasswordChanged ? 'status' : undefined}>
                  {isPasswordChanged
                    ? 'Your password was changed. Sign in with the new one.'
                    : isSignIn
                      ? 'Sign in to see your day.'
                      : 'Then plan your first day with Buddy.'}
                </p>

                {isSignIn ? (
                  <form key="signin" aria-label="Sign in" noValidate onSubmit={handleSignIn}>
                    <div className={styles.fields}>
                      <AuthField
                        label="Email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        disabled={isLoggingIn}
                        value={signInEmail}
                        onChange={edit(setSignInEmail, setSignInError)}
                      />
                      <AuthField
                        label="Password"
                        type="password"
                        name="password"
                        autoComplete="current-password"
                        required
                        autoFocus={isPasswordChanged}
                        disabled={isLoggingIn}
                        value={signInPassword}
                        onChange={edit(setSignInPassword, setSignInError)}
                      />
                    </div>
                    {signInError && (
                      <p className={styles.error} role="alert">
                        {signInError}
                      </p>
                    )}
                    <button type="submit" className={`ui-btn ui-btn-primary ${styles.submit}`} disabled={isLoggingIn}>
                      {isLoggingIn ? (
                        <>
                          <Spinner />
                          Signing in...
                        </>
                      ) : (
                        'Sign in'
                      )}
                    </button>
                    <p className={styles.line}>
                      <button type="button" className={styles.link} onClick={() => setIsResettingPassword(true)} disabled={isLoggingIn}>
                        Forgot your password?
                      </button>
                    </p>
                  </form>
                ) : (
                  <form key="signup" aria-label="Sign up" noValidate onSubmit={handleSignUp}>
                    <div className={styles.fields}>
                      <AuthField
                        label="Full name"
                        type="text"
                        name="name"
                        autoComplete="name"
                        disabled={isRegistering}
                        value={signUpFullName}
                        onChange={edit(setSignUpFullName, setSignUpError)}
                      />
                      <AuthField
                        label="Email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        required
                        disabled={isRegistering}
                        value={signUpEmail}
                        onChange={edit(setSignUpEmail, setSignUpError)}
                      />
                      <AuthField
                        label="Password"
                        type="password"
                        name="password"
                        autoComplete="new-password"
                        required
                        disabled={isRegistering}
                        value={signUpPassword}
                        onChange={edit(setSignUpPassword, setSignUpError)}
                      />
                    </div>
                    {signUpError && (
                      <p className={styles.error} role="alert">
                        {signUpError}
                      </p>
                    )}
                    <button type="submit" className={`ui-btn ui-btn-primary ${styles.submit}`} disabled={isRegistering}>
                      {isRegistering ? (
                        <>
                          <Spinner />
                          Creating account...
                        </>
                      ) : (
                        'Create account'
                      )}
                    </button>
                  </form>
                )}

                {/* One button for both modes, so it keeps focus when the form changes. */}
                <p className={styles.line}>
                  {isSignIn ? 'New to Milos?' : 'Already have an account?'}{' '}
                  <button type="button" className={styles.link} onClick={() => onModeChange(isSignIn ? 'signup' : 'signin')} disabled={isBusy}>
                    {isSignIn ? 'Create an account' : 'Sign in'}
                  </button>
                </p>
              </>
            )}
          </div>
        </main>
      </div>

      <AboutPanel />
    </div>
  )
}

export default AuthPage
