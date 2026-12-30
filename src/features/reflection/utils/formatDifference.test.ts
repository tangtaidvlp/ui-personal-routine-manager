import { describe, expect, it } from 'vitest'
import { formatDifference } from './formatDifference.ts'

describe('formatDifference', () => {
  it('formats the difference', () => {
    expect(formatDifference(60, 60)).toBe('same as planned')
    expect(formatDifference(90, 60)).toBe('+30m')
    expect(formatDifference(0, 60)).toBe('−1h')
  })
})
