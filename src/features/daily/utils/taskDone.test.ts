import { describe, expect, it } from 'vitest'
import { nextCompleted, shownDone } from './taskDone.ts'

const now = new Date(2026, 11, 10, 12, 0)
const task = (startTime: string, durationMinutes: number, completed: boolean | null) => ({ startTime, durationMinutes, completed })

describe('shownDone', () => {
  it('uses the stored value when set', () => {
    expect(shownDone(task('09:00', 30, false), '2026-12-09', now)).toBe(false)
    expect(shownDone(task('15:00', 30, true), '2026-12-10', now)).toBe(true)
  })

  it('untouched: done on past days, and today once ended (end time included)', () => {
    expect(shownDone(task('15:00', 30, null), '2026-12-09', now)).toBe(true)
    expect(shownDone(task('11:00', 60, null), '2026-12-10', now)).toBe(true)
    expect(shownDone(task('11:30', 60, null), '2026-12-10', now)).toBe(false)
    expect(shownDone(task('09:00', 30, null), '2026-12-11', now)).toBe(false)
  })

  it('an overnight task has not ended today', () => {
    expect(shownDone(task('23:00', 120, null), '2026-12-10', now)).toBe(false)
  })
})

describe('nextCompleted', () => {
  it('not shown done: mark done', () => {
    expect(nextCompleted(task('15:00', 30, null), '2026-12-10', now)).toBe(true)
    expect(nextCompleted(task('09:00', 30, false), '2026-12-10', now)).toBe(true)
  })

  it('shown done: dropped when ended, untouched when still ahead', () => {
    expect(nextCompleted(task('09:00', 30, null), '2026-12-10', now)).toBe(false)
    expect(nextCompleted(task('09:00', 30, true), '2026-12-10', now)).toBe(false)
    expect(nextCompleted(task('15:00', 30, true), '2026-12-10', now)).toBeNull()
  })
})
