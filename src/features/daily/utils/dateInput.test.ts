import { describe, expect, it } from 'vitest'
import { parseDateInputValue, toDateInputValue } from './dateInput.ts'

describe('toDateInputValue / parseDateInputValue', () => {
  it('pads month and day', () => {
    expect(toDateInputValue(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('round-trips, including a leap day and the year end', () => {
    for (const value of ['2028-02-29', '2026-12-31', '2026-01-01']) {
      expect(toDateInputValue(parseDateInputValue(value))).toBe(value)
    }
  })

  it('parses to local midnight', () => {
    const date = parseDateInputValue('2026-03-08')
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 2, 8, 0])
  })

  it('moves across a month boundary with setDate', () => {
    const date = parseDateInputValue('2026-01-31')
    date.setDate(date.getDate() + 1)
    expect(toDateInputValue(date)).toBe('2026-02-01')
  })
})
