import { useCallback, useEffect, useState } from 'react'
import { setAccessToken, setUnauthorizedHandler } from '../../../lib/api.ts'
import type { AuthUser } from '../../../context/AuthContext.ts'
import { clearUndoHistory } from '../../undo/hooks/useUndoRedo.ts'
import { loadUserSettings, resetUserSettings } from '../../settings/hooks/useUserSettings.ts'
import { resetTimeZoneSync, syncTimeZone, useTimeZoneSync } from '../../settings/hooks/useTimeZoneSync.ts'
import { fetchOnboardingStatus, login, logout, refresh, register, sendVerificationCode, toAuthUser, verifyEmail as verifyEmailCode } from '../api/auth.ts'

/**
 * Owns who is signed in: silent refresh on load, sign-in, sign-up, email verification, sign-out.
 * Sign-in, email verification and silent refresh share one `startSession` path. `isLoggedIn` is derived from `user`.
 */
export function useAuthSession() {
  const [user, setUser] = useState<AuthUser>(null)
  const [isOnboardCompleted, setIsOnboardCompleted] = useState(true)
  const [isChecking, setIsChecking] = useState(true)

  const startSession = useCallback(async (accessToken: string) => {
    setAccessToken(accessToken)
    const authUser = toAuthUser(accessToken)
    if (!authUser) throw new Error('Invalid access token')
    // Settings load in the background; the user is set only once the onboarding status is known,
    // so routing goes straight to the right page.
    if (authUser.id) void loadUserSettings(authUser.id)
    // The time zone is sent in parallel, so the first Today load already uses it (F020).
    const [onboarded] = await Promise.all([
      fetchOnboardingStatus(authUser.id ?? ''),
      authUser.id ? syncTimeZone(authUser.id) : undefined,
    ])
    setIsOnboardCompleted(onboarded)
    setUser(authUser)
  }, [])

  useEffect(() => {
    const silentReauth = async () => {
      try {
        const data = await refresh()
        await startSession(data.accessToken)
      } catch (error) {
        console.error('Silent re-auth failed', error)
      } finally {
        setIsChecking(false)
      }
    }
    void silentReauth()
  }, [startSession])

  // B014: when a request gets 401, renew the access token once; if that fails the session is gone.
  useEffect(() => {
    setUnauthorizedHandler(async () => {
      try {
        const data = await refresh()
        setAccessToken(data.accessToken)
        return data.accessToken
      } catch {
        resetTimeZoneSync()
        clearUndoHistory()
        setUser(null)
        setIsOnboardCompleted(true)
        setAccessToken(null)
        return null
      }
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  const signIn = useCallback(
    async (email: string, password: string) => {
      const data = await login(email, password)
      await startSession(data.accessToken)
    },
    [startSession],
  )

  const signUp = useCallback((email: string, password: string, username: string) => register(email, password, username), [])

  const verifyEmail = useCallback(
    async (email: string, password: string, code: string) => {
      const data = await verifyEmailCode(email, password, code)
      await startSession(data.accessToken)
    },
    [startSession],
  )

  const signOut = useCallback(async () => {
    // Send a pending settings save while the session is still valid, then forget the user (specs/F006 U5).
    await resetUserSettings()
    try {
      await logout()
    } catch (error) {
      console.error('Logout request failed', error)
    } finally {
      resetTimeZoneSync()
      clearUndoHistory()
      setUser(null)
      setIsOnboardCompleted(true)
      setAccessToken(null)
    }
  }, [])

  useTimeZoneSync(user?.id)

  const markOnboarded = useCallback(() => setIsOnboardCompleted(true), [])

  return { user, isLoggedIn: user !== null, isOnboardCompleted, isChecking, signIn, signUp, verifyEmail, sendVerificationCode, signOut, markOnboarded }
}
