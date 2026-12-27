import { describe, expect, it } from 'vitest'
import { dropStartMinutes } from './dropStart.ts'

describe('dropStartMinutes', () => {
  it('snaps the pointer to 5 minutes', () => {
    expect(dropStartMinutes(1402, 0.6, 30)).toBe(840)
    expect(dropStartMinutes(100, 1, 30)).toBe(100)
    expect(dropStartMinutes(103, 1, 30)).toBe(105)
  })

  it('stays within the day', () => {
    expect(dropStartMinutes(-20, 1, 30)).toBe(0)
    expect(dropStartMinutes(1439, 1, 30)).toBe(1410)
    expect(dropStartMinutes(1439, 1, 7)).toBe(1430)
    expect(dropStartMinutes(500, 1, 1440)).toBe(0)
  })
})
