import { afterEach, describe, expect, it, vi } from 'vitest'
import { deviceTimeZone, shouldSendTimeZone } from './timeZone.ts'

afterEach(() => vi.restoreAllMocks())

describe('deviceTimeZone', () => {
  it('returns the resolved IANA zone', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: 'Asia/Ho_Chi_Minh' } as Intl.ResolvedDateTimeFormatOptions)
    expect(deviceTimeZone()).toBe('Asia/Ho_Chi_Minh')
  })

  it('returns null for an empty zone', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: '' } as Intl.ResolvedDateTimeFormatOptions)
    expect(deviceTimeZone()).toBeNull()
  })
})

describe('shouldSendTimeZone', () => {
  it('sends the first time and when the zone changed', () => {
    expect(shouldSendTimeZone('Asia/Tokyo', null)).toBe(true)
    expect(shouldSendTimeZone('Asia/Tokyo', 'Europe/Paris')).toBe(true)
  })

  it('skips an unchanged or missing zone', () => {
    expect(shouldSendTimeZone('Asia/Tokyo', 'Asia/Tokyo')).toBe(false)
    expect(shouldSendTimeZone(null, null)).toBe(false)
    expect(shouldSendTimeZone(null, 'Asia/Tokyo')).toBe(false)
  })
})
