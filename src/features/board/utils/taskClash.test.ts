import { describe, expect, it } from 'vitest'
import { findClash } from './taskClash.ts'

const deep = { id: 'a', name: 'Deep work', startTime: '09:00', durationMinutes: 120 }
const sleep = { id: 'b', name: 'Sleep', startTime: '22:00', durationMinutes: 480 }
const tasks = [sleep, deep]

describe('findClash', () => {
  it.each([
    ['starts inside', 600, 30],
    ['runs into it', 510, 60],
    ['covers it', 480, 300],
  ])('finds the task when the slot %s', (_case, start, duration) => {
    expect(findClash(tasks, start, duration)).toBe(deep)
  })

  it('lets tasks touch end to start', () => {
    expect(findClash(tasks, 510, 30)).toBeUndefined()
    expect(findClash(tasks, 660, 60)).toBeUndefined()
  })

  it('wraps an overnight task, in both directions', () => {
    expect(findClash(tasks, 300, 30)).toBe(sleep)
    expect(findClash([{ ...deep, startTime: '00:30' }], 1410, 90)?.id).toBe('a')
  })

  it('ignores the task being edited, and names the earliest of several', () => {
    expect(findClash(tasks, 540, 30, 'a')).toBeUndefined()
    expect(findClash(tasks, 0, 1440)).toBe(deep)
  })

  it('reads a start time that carries seconds', () => {
    expect(findClash([{ ...deep, startTime: '09:00:00' }], 540, 30)).toBeDefined()
  })
})
