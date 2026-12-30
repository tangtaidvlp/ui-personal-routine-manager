import { describe, expect, it } from 'vitest'
import { isFutureDate } from './reflectionAvailability.ts'

describe('isFutureDate', () => {
  it('is true only after today, across year ends', () => {
    expect(isFutureDate('2026-11-22', '2026-11-21')).toBe(true)
    expect(isFutureDate('2027-01-01', '2026-12-31')).toBe(true)
    expect(isFutureDate('2026-11-21', '2026-11-21')).toBe(false)
    expect(isFutureDate('2025-12-31', '2026-01-01')).toBe(false)
  })
})
