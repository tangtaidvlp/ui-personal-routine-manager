import { describe, expect, it, vi } from 'vitest'
import type { BuddyChange } from '../types/buddyPage.ts'
import { hasDay, hasGoals, hasReflection, publishBuddyChanges, routineTypesIn, subscribeBuddyChanges } from './buddyChanges.ts'

const changes: BuddyChange[] = [
  { scope: 'DAY', date: '2026-12-04' },
  { scope: 'ROUTINE', routineType: 'WEEKEND' },
  { scope: 'REFLECTION', date: '2026-12-03' },
]

describe('buddyChanges bus', () => {
  it('delivers published changes until unsubscribed', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeBuddyChanges(listener)
    publishBuddyChanges(changes)
    expect(listener).toHaveBeenCalledWith(changes)
    unsubscribe()
    publishBuddyChanges(changes)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('publishes nothing for an empty list', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeBuddyChanges(listener)
    publishBuddyChanges([])
    unsubscribe()
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('matchers', () => {
  it('hasDay matches the DAY scope with that date only', () => {
    expect(hasDay(changes, '2026-12-04')).toBe(true)
    expect(hasDay(changes, '2026-12-03')).toBe(false)
  })

  it('hasReflection matches the REFLECTION scope with that date only', () => {
    expect(hasReflection(changes, '2026-12-03')).toBe(true)
    expect(hasReflection(changes, '2026-12-04')).toBe(false)
  })

  it('routineTypesIn lists each changed routine type once', () => {
    expect(routineTypesIn([...changes, { scope: 'ROUTINE', routineType: 'WEEKEND' }])).toEqual(['WEEKEND'])
    expect(routineTypesIn([])).toEqual([])
  })

  it('hasGoals matches GOALS', () => {
    expect(hasGoals(changes)).toBe(false)
    expect(hasGoals([{ scope: 'GOALS' }])).toBe(true)
  })
})
