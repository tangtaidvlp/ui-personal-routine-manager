import { describe, expect, it } from 'vitest'
import type { BoardTask } from '../../board/types/board.ts'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import { dayCategoryShare } from './dayCategoryShare.ts'

const category = (id: string, name: string): TaskCategory => ({ id, name, includes: null, purpose: null, color: 'blue' })
const task = (durationMinutes: number, categoryId?: string | null): BoardTask => ({
  name: 't',
  startTime: '00:00',
  durationMinutes,
  categoryId,
})
const categories = [category('w', 'Work'), category('h', 'Health')]

describe('dayCategoryShare', () => {
  it('splits the day by category, uncategorised last', () => {
    const result = dayCategoryShare([task(120), task(60, 'h'), task(480, 'w')], categories)
    expect(result.shares.map((s) => s.name)).toEqual(['Work', 'Health', 'Uncategorised'])
    expect(result.shares.map((s) => Number(s.percent.toFixed(1)))).toEqual([33.3, 4.2, 8.3])
    expect(result.shares[0].color).toBe('blue')
    expect(result.shares[2].color).toBeNull()
    expect(result.plannedMinutes).toBe(660)
    expect(result.freeMinutes).toBe(780)
    expect(result.scaleMinutes).toBe(1440)
  })

  it('scales to the planned total over 24 h', () => {
    const result = dayCategoryShare([task(1000, 'w'), task(560, 'h')], categories)
    expect(result.plannedMinutes).toBe(1560)
    expect(result.freeMinutes).toBe(0)
    expect(result.scaleMinutes).toBe(1560)
    expect(result.shares[0].percent).toBeCloseTo((1000 / 1560) * 100)
  })

  it('has all free time and no shares without tasks', () => {
    expect(dayCategoryShare([], categories)).toEqual({ shares: [], plannedMinutes: 0, freeMinutes: 1440, scaleMinutes: 1440 })
  })

  it('counts a deleted category as Uncategorised', () => {
    const result = dayCategoryShare([task(60, 'gone'), task(30)], categories)
    expect(result.shares).toHaveLength(1)
    expect(result.shares[0]).toMatchObject({ categoryId: null, name: 'Uncategorised', minutes: 90 })
  })

  it('counts everything as Uncategorised when categories are not loaded', () => {
    const result = dayCategoryShare([task(60, 'w')])
    expect(result.shares).toHaveLength(1)
    expect(result.shares[0].categoryId).toBeNull()
  })

  it('drops zero-minute shares', () => {
    expect(dayCategoryShare([task(0, 'w')], categories).shares).toEqual([])
  })
})
