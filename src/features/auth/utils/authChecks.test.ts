import { describe, expect, it } from 'vitest'
import { checkCredentials, checkEmail } from './authChecks.ts'

describe('checkEmail', () => {
  it('asks for an email or accepts it', () => {
    expect(checkEmail('ann')).toBe('Enter your email address.')
    expect(checkEmail(' ann@host.com ')).toBeNull()
  })
})

describe('checkCredentials', () => {
  it.each(['', '   ', 'ann', 'ann@host', 'a nn@host.com', '@host.com'])('asks for an email for "%s"', (email) => {
    expect(checkCredentials(email, 'pw')).toBe('Enter your email address.')
  })

  it('asks for the email first when both are empty', () => {
    expect(checkCredentials('', '')).toBe('Enter your email address.')
  })

  it('asks for a password', () => {
    expect(checkCredentials('ann@host.com', '')).toBe('Enter your password.')
  })

  it('accepts a padded email and any non-empty password', () => {
    expect(checkCredentials(' ann@host.com ', ' ')).toBeNull()
  })
})
