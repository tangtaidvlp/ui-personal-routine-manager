import { describe, expect, it } from 'vitest'
import { formatHours } from './categoryTime.ts'

describe('formatHours', () => {
  it('formats minutes with one decimal', () => {
    expect(formatHours(0)).toBe('0.0 h')
    expect(formatHours(59)).toBe('1.0 h')
    expect(formatHours(90)).toBe('1.5 h')
    expect(formatHours(1800)).toBe('30.0 h')
  })
})
