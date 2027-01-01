import { describe, expect, it } from 'vitest'
import { formatDayMonthYear } from './formatDayMonthYear.ts'

describe('formatDayMonthYear', () => {
  it('writes day/month/year in two digits each', () => {
    expect(formatDayMonthYear(new Date('2026-09-08T12:00:00'))).toBe('08/09/26')
  })

  it('is empty for a missing or broken date', () => {
    expect(formatDayMonthYear(new Date(''))).toBe('')
    expect(formatDayMonthYear(new Date('soon'))).toBe('')
  })
})
