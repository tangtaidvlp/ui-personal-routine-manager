import { describe, expect, it } from 'vitest'
import { dayMonth } from './dayLabel.ts'

describe('dayMonth', () => {
  it('does not pad day or month', () => {
    expect(dayMonth('2026-12-06')).toBe('6/12')
  })
})
