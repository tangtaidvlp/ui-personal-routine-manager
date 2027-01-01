import { describe, expect, it } from 'vitest'
import { taskLayout, taskTimeText } from './taskCard.ts'

describe('taskLayout', () => {
  it.each([
    [0, 'small'],
    [23, 'small'],
    [24, 'one'],
    [57, 'one'],
    [58, 'two'],
  ])('%spx is %s', (height, layout) => {
    expect(taskLayout(height)).toBe(layout)
  })
})

describe('taskTimeText', () => {
  const task = { start: 420, duration: 30, isPhone: false, layout: 'one' as const }

  it('shows the range on the web, with the time left for the current task', () => {
    expect(taskTimeText(task)).toBe('07:00-07:30 (30m)')
    expect(taskTimeText({ ...task, start: 540, duration: 120, minutesLeft: 100 })).toBe('09:00-11:00 (2h), 1h 40m left')
  })

  it('shows the length on a one-row phone card and the range on a two-row one', () => {
    expect(taskTimeText({ ...task, isPhone: true })).toBe('30m')
    expect(taskTimeText({ ...task, isPhone: true, layout: 'small' })).toBe('30m')
    expect(taskTimeText({ ...task, isPhone: true, start: 720, duration: 60, layout: 'two' })).toBe('12:00-13:00 (1h)')
  })

  it('shows only the time left for the current task on a phone', () => {
    expect(taskTimeText({ ...task, isPhone: true, layout: 'two', minutesLeft: 100 })).toBe('1h 40m left')
  })

  it('wraps an overnight end past midnight', () => {
    expect(taskTimeText({ ...task, start: 1320, duration: 480 })).toBe('22:00-06:00 (8h)')
  })

  it('writes hours and minutes together', () => {
    expect(taskTimeText({ ...task, start: 750, duration: 90 })).toBe('12:30-14:00 (1h30m)')
  })
})
