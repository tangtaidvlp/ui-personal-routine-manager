import { describe, expect, it } from 'vitest'
import { needsInkTick, taskLayout, taskTimeText } from './taskCard.ts'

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
    expect(taskTimeText(task)).toBe('07:00 to 07:30')
    expect(taskTimeText({ ...task, start: 540, duration: 120, minutesLeft: 100 })).toBe('09:00 to 11:00, 1h 40m left')
  })

  it('shows the length on a one-row phone card and the range on a two-row one', () => {
    expect(taskTimeText({ ...task, isPhone: true })).toBe('30m')
    expect(taskTimeText({ ...task, isPhone: true, layout: 'small' })).toBe('30m')
    expect(taskTimeText({ ...task, isPhone: true, start: 720, duration: 60, layout: 'two' })).toBe('12:00 to 13:00')
  })

  it('shows only the time left for the current task on a phone', () => {
    expect(taskTimeText({ ...task, isPhone: true, layout: 'two', minutesLeft: 100 })).toBe('1h 40m left')
  })

  it('wraps an overnight end past midnight', () => {
    expect(taskTimeText({ ...task, start: 1320, duration: 480 })).toBe('22:00 to 06:00')
  })
})

describe('needsInkTick', () => {
  it.each(['#AAB3BF', '#EEB692', '#E07B39'])('is ink on %s', (accent) => {
    expect(needsInkTick(accent)).toBe(true)
  })

  it.each(['#10A36B', '#1A6FD4', '#6F7E94', '#D94A6A', '#7C5CD6', '#000000'])('is white on %s', (accent) => {
    expect(needsInkTick(accent)).toBe(false)
  })
})
