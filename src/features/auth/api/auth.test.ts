// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { changeForgottenPassword, checkPasswordResetCode, decodeJwt, requestPasswordReset, sendVerificationCode, toAuthUser, verifyEmail } from './auth.ts'
import { apiRequest } from '../../../lib/api.ts'

vi.mock('../../../lib/api.ts', () => ({ apiRequest: vi.fn() }))

function makeToken(claims: Record<string, unknown>): string {
  const payload = btoa(JSON.stringify(claims)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `header.${payload}.signature`
}

describe('decodeJwt', () => {
  it('returns the claims of a well-formed token', () => {
    expect(decodeJwt(makeToken({ sub: 'u1', email: 'a@b.c' }))).toEqual({ sub: 'u1', email: 'a@b.c' })
  })

  it('decodes non-ASCII claims', () => {
    const utf8 = btoa(unescape(encodeURIComponent(JSON.stringify({ name: 'Nguyễn' })))).replace(/=+$/, '')
    expect(decodeJwt(`h.${utf8}.s`)).toEqual({ name: 'Nguyễn' })
  })

  it('returns null for a malformed token', () => {
    expect(decodeJwt('not-a-jwt')).toBeNull()
    expect(decodeJwt('a.%%%.c')).toBeNull()
    expect(decodeJwt('')).toBeNull()
  })
})

describe('toAuthUser', () => {
  it('maps sub, email and name', () => {
    expect(toAuthUser(makeToken({ sub: 'u1', email: 'a@b.c', name: 'Ann' }))).toEqual({ id: 'u1', email: 'a@b.c', name: 'Ann' })
  })

  it('falls back to the email for a missing name', () => {
    expect(toAuthUser(makeToken({ sub: 'u1', email: 'a@b.c' }))?.name).toBe('a@b.c')
  })

  it('falls back to userId / id for the id and to sub for the email', () => {
    expect(toAuthUser(makeToken({ userId: 'u2' }))?.id).toBe('u2')
    expect(toAuthUser(makeToken({ id: 'u3' }))?.id).toBe('u3')
    expect(toAuthUser(makeToken({ sub: 'u4' }))).toEqual({ id: 'u4', email: 'u4', name: '' })
  })

  it('gives empty strings when no claims are present', () => {
    expect(toAuthUser(makeToken({}))).toEqual({ id: '', email: '', name: '' })
  })

  it('returns null for a malformed token', () => {
    expect(toAuthUser('garbage')).toBeNull()
  })
})

describe('email verification calls', () => {
  it('posts the code with the credentials, and the credentials alone for a new code', async () => {
    await verifyEmail('a@b.c', 'pw', '123456')
    expect(apiRequest).toHaveBeenLastCalledWith('/api/v1/auth/verify-email', { method: 'POST', json: { email: 'a@b.c', password: 'pw', code: '123456' } })
    await sendVerificationCode('a@b.c', 'pw')
    expect(apiRequest).toHaveBeenLastCalledWith('/api/v1/auth/verification-code', { method: 'POST', json: { email: 'a@b.c', password: 'pw' } })
  })
})

describe('password reset calls', () => {
  it('posts the email, then the code, then the key with the new password', async () => {
    await requestPasswordReset('a@b.c')
    expect(apiRequest).toHaveBeenLastCalledWith('/api/v1/auth/password-reset', { method: 'POST', json: { email: 'a@b.c' } })
    await checkPasswordResetCode('a@b.c', '123456')
    expect(apiRequest).toHaveBeenLastCalledWith('/api/v1/auth/password-reset/code', { method: 'POST', json: { email: 'a@b.c', code: '123456' } })
    await changeForgottenPassword('a@b.c', 'key', 'new-pw')
    expect(apiRequest).toHaveBeenLastCalledWith('/api/v1/auth/password-reset/password', {
      method: 'POST',
      json: { email: 'a@b.c', resetKey: 'key', newPassword: 'new-pw' },
    })
  })
})
