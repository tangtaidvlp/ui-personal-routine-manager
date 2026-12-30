import { describe, expect, it } from 'vitest'
import { formatClock, parseClock } from './clockText.ts'

describe('parseClock', () => {
  it.each([['1605', 965], ['905', 545], ['16:05', 965], ['9:05', 545], [' 0000 ', 0], ['23:59', 1439]])('reads %s', (text, minutes) => {
    expect(parseClock(text)).toBe(minutes)
  })

  it.each(['', '9', '96', '1660', '2500', '24:00', 'ab:cd', '12345', '-100'])('refuses "%s"', (text) => {
    expect(parseClock(text)).toBeNull()
  })

  it('allows 24:00 only as an end', () => {
    expect(parseClock('2400', { allowsMidnightEnd: true })).toBe(1440)
    expect(parseClock('2401', { allowsMidnightEnd: true })).toBeNull()
  })
})

describe('formatClock', () => {
  it.each([[0, '00:00'], [545, '09:05'], [1440, '24:00'], [1800, '06:00']])('writes %i as %s', (minutes, text) => {
    expect(formatClock(minutes)).toBe(text)
  })
})
