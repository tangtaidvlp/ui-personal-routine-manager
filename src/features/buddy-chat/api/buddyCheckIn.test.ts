import { describe, expect, it } from 'vitest'
import { parseCheckInResponse } from './buddyCheckIn.ts'

const message = { seq: 41, role: 'assistant', content: 'Morning!', createdAt: '2026-12-01T00:42:10Z' }

describe('parseCheckInResponse', () => {
  it('reads a posted check-in', () => {
    expect(parseCheckInResponse({ posted: true, message })).toEqual({ posted: true, message })
  })

  it('reads not posted', () => {
    expect(parseCheckInResponse({ posted: false, message: null })).toEqual({ posted: false })
  })

  it('treats a malformed message as not posted', () => {
    expect(parseCheckInResponse({ posted: true, message: { ...message, seq: 'x' } })).toEqual({ posted: false })
    expect(parseCheckInResponse({ posted: true, message: { ...message, content: 5 } })).toEqual({ posted: false })
    expect(parseCheckInResponse({ posted: true, message: { ...message, role: 'user' } })).toEqual({ posted: false })
  })

  it('treats missing fields as not posted', () => {
    expect(parseCheckInResponse({ posted: true })).toEqual({ posted: false })
    expect(parseCheckInResponse({})).toEqual({ posted: false })
    expect(parseCheckInResponse(null)).toEqual({ posted: false })
  })
})
