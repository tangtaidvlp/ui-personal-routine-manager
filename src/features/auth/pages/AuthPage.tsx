import { useState, type FormEvent } from 'react'
import type { AuthMode } from '../types/auth.ts'
import type { RegisterResponse } from '../api/auth.ts'
import ThemeControl from '../../../components/ThemeControl.tsx'
import { MilosLogo } from '../../../components/icons/index.ts'
import styles from './AuthPage.module.css'

type AuthPageProps = {
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (email: string, password: string, username: string) => Promise<RegisterResponse>
}

function Spinner() {
  return (
    <svg className="spinner" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="path" cx="12" cy="12" r="10" fill="none" strokeWidth="3" />
    </svg>
  )
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  )
}

function AppleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  )
}

function AuthPage({ onSignIn, onSignUp }: AuthPageProps) {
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
  const [signUpSuccess, setSignUpSuccess] = useState<string | null>(null)

  const onModeChange = (nextMode: AuthMode) => {
    if (isLoggingIn || isRegistering) {
      return
    }

    setMode(nextMode)
    setSignInError(null)
    setSignUpError(null)
    setSignUpSuccess(null)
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
      setSignInError(err instanceof Error ? err.message : String(err))
    } finally {
      setIsLoggingIn(false)
    }
  }

  const handleSignUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsRegistering(true)
    setSignUpError(null)
    setSignUpSuccess(null)

    try {
      const data = await onSignUp(signUpEmail, signUpPassword, signUpFullName)
      const registeredEmail = signUpEmail

      setSignUpSuccess('User registered successfully. Welcome ' + data.userName)
      setSignUpFullName('')
      setSignUpEmail('')
      setSignUpPassword('')

      window.setTimeout(() => {
        setMode('signin')
        setSignInEmail(registeredEmail)
      }, 1500)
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
            <a href="#" className={styles.forgot} onClick={(event) => isBusy && event.preventDefault()}>
              Forgot Password?
            </a>
          </form>
        ) : (
          <form className={styles.form} aria-label="Sign up" onSubmit={handleSignUp}>
            {signUpError && (
              <div className="alert alert-error" role="alert">
                <span>{signUpError}</span>
              </div>
            )}
            {signUpSuccess && (
              <div className={`alert ${styles.success}`} role="alert">
                <span>{signUpSuccess}</span>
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
            <div className={styles.social}>
              <button type="button" className={`ui-btn ${styles.socialButton}`} aria-label="Sign up with Google" disabled={isBusy}>
                <GoogleIcon />
              </button>
              <button type="button" className={`ui-btn ${styles.socialButton}`} aria-label="Sign up with Facebook" disabled={isBusy}>
                <FacebookIcon />
              </button>
              <button type="button" className={`ui-btn ${styles.socialButton}`} aria-label="Sign up with Apple" disabled={isBusy}>
                <AppleIcon />
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  )
}

export default AuthPage
