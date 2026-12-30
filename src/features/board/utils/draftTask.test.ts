import { describe, expect, it } from 'vitest'
import { nextDefaultDraftTask } from './draftTask.ts'

describe('nextDefaultDraftTask', () => {
  const at = (h: number, m: number) => nextDefaultDraftTask(new Date(2026, 5, 1, h, m))

  it('rounds up to the next half hour', () => {
    expect(at(10, 1).startTime).toBe('10:30')
    expect(at(10, 31).startTime).toBe('11:00')
  })

  it('keeps an exact half hour', () => {
    expect(at(9, 30).startTime).toBe('09:30')
    expect(at(0, 0).startTime).toBe('00:00')
  })

  it('never goes past 23:30', () => {
    expect(at(23, 45).startTime).toBe('23:30')
    expect(at(23, 59).startTime).toBe('23:30')
  })

  it('is a blank 30-minute task', () => {
    expect(at(8, 0)).toEqual({ name: '', startTime: '08:00', durationMinutes: 30 })
  })
})
