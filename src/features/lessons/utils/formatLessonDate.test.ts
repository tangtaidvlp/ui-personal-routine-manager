import { describe, expect, it } from 'vitest'
import { formatLessonDate } from './formatLessonDate.ts'

const now = new Date(2026, 11, 31)

describe('formatLessonDate', () => {
  it('leaves this year out and adds any other', () => {
    expect(formatLessonDate('2026-09-09T12:00:00', now)).toBe('9 Sep')
    expect(formatLessonDate('2025-12-28T12:00:00', now)).toBe('28 Dec 2025')
  })

  it('is empty for a missing or broken date', () => {
    expect(formatLessonDate('', now)).toBe('')
    expect(formatLessonDate('soon', now)).toBe('')
  })
})
