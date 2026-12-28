import { describe, expect, it } from 'vitest'
import { nextQuarterHour, scheduleError } from './scheduleForm.ts'

const at = (hours: number, minutes: number) => new Date(2026, 2, 10, hours, minutes)

describe('nextQuarterHour', () => {
  it('rounds up and stops at 23:45', () => {
    expect(nextQuarterHour(at(9, 0))).toBe('09:00')
    expect(nextQuarterHour(at(9, 1))).toBe('09:15')
    expect(nextQuarterHour(at(23, 59))).toBe('23:45')
  })
})

describe('scheduleError', () => {
  const today = '2026-03-10'
  it('accepts a block that ends by 24:00', () => {
    expect(scheduleError(today, '23:30', 30, today)).toBeNull()
  })
  it('refuses an empty field, a past day and a block past 24:00', () => {
    expect(scheduleError('', '09:00', 30, today)).toBe('Pick a day and a time.')
    expect(scheduleError('2026-03-09', '09:00', 30, today)).toBe("Past days can't be scheduled.")
    expect(scheduleError(today, '23:45', 30, today)).toBe('The task must end by 24:00.')
  })
})
