import { describe, expect, it } from 'vitest'
import { isBuddyAsleep } from './isBuddyAsleep.ts'

describe('isBuddyAsleep', () => {
  it('sleeps from 23:00 until 06:00', () => {
    expect([22, 23, 0, 5, 6, 12].map(isBuddyAsleep)).toEqual([false, true, true, true, false, false])
  })
})
