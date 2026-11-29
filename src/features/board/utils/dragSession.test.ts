import { describe, expect, it } from 'vitest'
import { breaksCap, dropUpdates, formatTime, parseTime, ranOutOfRoom, toTimedTasks } from './dragSession.ts'
import type { DragChange, Position } from './dragPreview.ts'
import type { BoardTask } from '../types/board.ts'

const task = (id: string, startTime: string, durationMinutes: number, extra: Partial<BoardTask> = {}): BoardTask => ({
  id,
  name: `Task ${id}`,
  startTime,
  durationMinutes,
  ...extra,
})

describe('parseTime / formatTime', () => {
  it('reads HH:mm and HH:mm:ss, falls back to 0', () => {
    expect(parseTime('09:30')).toBe(570)
    expect(parseTime('09:30:00')).toBe(570)
    expect(parseTime('nonsense')).toBe(0)
    expect(parseTime('24:00')).toBe(0)
  })

  it('formats minutes, wrapping past midnight', () => {
    expect(formatTime(570)).toBe('09:30')
    expect(formatTime(1440 + 65)).toBe('01:05')
  })
})

describe('toTimedTasks', () => {
  it('turns tasks into start/duration minutes and keeps overlay', () => {
    expect(toTimedTasks([task('a', '09:00', 60, { overlay: false })])).toEqual([
      { id: 'a', start: 540, duration: 60, overlay: false },
    ])
  })
})

describe('breaksCap', () => {
  const timed = toTimedTasks([task('a', '10:00', 60), task('b', '10:00', 60), task('c', '10:00', 60), task('d', '12:00', 60)])

  it('is true when a changed task makes a 4th at one moment', () => {
    const positions = new Map<string | undefined, Position>([['d', { start: 630, duration: 60 }]])
    expect(breaksCap(timed, positions)).toBe(true)
  })

  it('is false when the moved task stays under the cap', () => {
    const positions = new Map<string | undefined, Position>([['d', { start: 780, duration: 60 }]])
    expect(breaksCap(timed, positions)).toBe(false)
  })

  it('does not blame a task the drag did not change', () => {
    // Three at 10:00 plus d placed unchanged: nothing changed, nothing blamed.
    const crowded = toTimedTasks([task('a', '10:00', 60), task('b', '10:00', 60), task('c', '10:00', 60), task('d', '10:00', 60)])
    const positions = new Map<string | undefined, Position>([['d', { start: 600, duration: 60 }]])
    expect(breaksCap(crowded, positions)).toBe(false)
  })
})

describe('ranOutOfRoom', () => {
  const move = (liveStart: number): DragChange => ({
    mode: 'move',
    taskId: 'a',
    originalStart: 600,
    originalDuration: 60,
    liveStart,
    liveDuration: 60,
  })
  const resize = (liveDuration: number): DragChange => ({ ...move(600), mode: 'resize', liveDuration })

  it('is true when a downward move shows earlier than asked', () => {
    expect(ranOutOfRoom(move(700), { start: 650, duration: 60 })).toBe(true)
  })

  it('is false when the move shows where it was asked, or goes up', () => {
    expect(ranOutOfRoom(move(700), { start: 700, duration: 60 })).toBe(false)
    expect(ranOutOfRoom(move(500), { start: 500, duration: 60 })).toBe(false)
    expect(ranOutOfRoom(move(700), undefined)).toBe(false)
  })

  it('is true when a grow shows shorter than asked', () => {
    expect(ranOutOfRoom(resize(120), { start: 600, duration: 90 })).toBe(true)
    expect(ranOutOfRoom(resize(120), { start: 600, duration: 120 })).toBe(false)
  })
})

describe('dropUpdates', () => {
  it('returns only the tasks in the map, in the save shape', () => {
    const tasks = [
      task('a', '09:00', 60, { description: 'd', color: 'green', completed: true, overlay: true }),
      task('b', '10:00', 30),
      task('c', '11:00', 30),
    ]
    const positions = new Map<string | undefined, Position>([
      ['a', { start: 570, duration: 60 }],
      ['b', { start: 630, duration: 30 }],
    ])
    expect(dropUpdates(tasks, positions)).toEqual([
      { id: 'a', name: 'Task a', description: 'd', color: 'green', startTime: '09:30', durationMinutes: 60, completed: true },
      { id: 'b', name: 'Task b', description: undefined, color: undefined, startTime: '10:30', durationMinutes: 30, completed: undefined },
    ])
  })
})
