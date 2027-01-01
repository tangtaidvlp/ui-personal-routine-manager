import { apiRequest } from '../../../lib/api.ts'
import type { AuthUser } from '../../../context/AuthContext.ts'

type LoginResponse = {
  accessToken: string
  expiresIn?: number
  user?: { id?: string; email?: string; name?: string; onboardCompleted?: boolean }
}

type RefreshResponse = { accessToken: string; expiresIn?: number }

export type RegisterResponse = { userId: string; email: string; userName: string; message?: string }

// GET /api/users/{id}/onboarding/complete returns the User entity, whose flag is `onboardCompleted`.
// Older code read `onboardingCompleted` (always undefined), which sent onboarded users back to /onboarding.
type OnboardingStatus = { onboardCompleted?: boolean; onboardingCompleted?: boolean }

type JwtClaims = { sub?: string; userId?: string; id?: string; email?: string; name?: string }

export function login(email: string, password: string): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/v1/auth/login', { method: 'POST', json: { email, password } })
}

export function verifyEmail(email: string, password: string, code: string): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/v1/auth/verify-email', { method: 'POST', json: { email, password, code } })
}

/** Emails a new code; the password proves the account is the caller's. */
export async function sendVerificationCode(email: string, password: string): Promise<void> {
  await apiRequest('/api/v1/auth/verification-code', { method: 'POST', json: { email, password } })
}

/** Emails a reset code; the answer never tells whether the account exists. */
export async function requestPasswordReset(email: string): Promise<void> {
  await apiRequest('/api/v1/auth/password-reset', { method: 'POST', json: { email } })
}

/** Swaps the emailed code for the key that allows one new password. */
export function checkPasswordResetCode(email: string, code: string): Promise<{ resetKey: string }> {
  return apiRequest<{ resetKey: string }>('/api/v1/auth/password-reset/code', { method: 'POST', json: { email, code } })
}

export async function changeForgottenPassword(email: string, resetKey: string, newPassword: string): Promise<void> {
  await apiRequest('/api/v1/auth/password-reset/password', { method: 'POST', json: { email, resetKey, newPassword } })
}

export function register(email: string, password: string, username: string): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>('/api/v1/auth/register', { method: 'POST', json: { email, password, username } })
}

export function refresh(): Promise<RefreshResponse> {
  return apiRequest<RefreshResponse>('api/v1/auth/refresh', { method: 'POST' })
}

export async function logout(): Promise<void> {
  await apiRequest('/api/v1/auth/logout', { method: 'POST' })
}

export async function fetchOnboardingStatus(userId: string): Promise<boolean> {
  const status = await apiRequest<OnboardingStatus | null>(`api/users/${userId}/onboarding/complete`, { method: 'GET' })
  return Boolean(status?.onboardCompleted ?? status?.onboardingCompleted)
}

/** Reads the claims of a JWT without verifying it; null when the token is malformed. */
export function decodeJwt(token: string): JwtClaims | null {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((character) => '%' + ('00' + character.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    )
    return JSON.parse(jsonPayload)
  } catch {
    return null
  }
}

/** The one place that builds the signed-in user, for sign-in and silent refresh alike. */
export function toAuthUser(accessToken: string): NonNullable<AuthUser> | null {
  const claims = decodeJwt(accessToken)
  if (!claims) return null
  return {
    id: claims.sub || claims.userId || claims.id || '',
    email: claims.email || claims.sub || '',
    // Display name = username (the JWT `name` claim), else the email (specs/F006 FR-003).
    name: claims.name || claims.email || '',
  }
}
