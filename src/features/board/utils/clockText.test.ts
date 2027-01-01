import { describe, expect, it } from 'vitest'
import { formatClock, parseClock } from './clockText.ts'

describe('parseClock', () => {
  it.each([['16:05', 965], ['9:05', 545], [' 00:00 ', 0], ['23:59', 1439]])('reads %s', (text, minutes) => {
    expect(parseClock(text)).toBe(minutes)
  })

  it.each(['', '9', '1605', '16:60', '25:00', '24:00', 'ab:cd', '-1:00'])('refuses "%s"', (text) => {
    expect(parseClock(text)).toBeNull()
  })
})

describe('formatClock', () => {
  it.each([[0, '00:00'], [545, '09:05'], [1440, '24:00'], [1800, '06:00']])('writes %i as %s', (minutes, text) => {
    expect(formatClock(minutes)).toBe(text)
  })
})
