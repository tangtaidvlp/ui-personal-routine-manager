/** The pure parts of a drag session shared by the Timeline and the Circle (F019). Minutes from 00:00. */
import type { DragChange, Position, TimedTask } from './dragPreview.ts'
import { breaksOverlapCap } from './overlapCap.ts'
import type { BoardTask } from '../types/board.ts'

const MINUTES_PER_DAY = 1440

/** "HH:mm" (or "HH:mm:ss") to minutes; anything else is `fallback`. */
export function parseTime(value: unknown, fallback = 0): number {
  if (typeof value === 'string') {
    const match = value.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
    if (match) {
      const hours = Number(match[1])
      const minutes = Number(match[2])
      if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) return hours * 60 + minutes
    }
  }
  return fallback
}

/** Minutes to "HH:mm", wrapping past midnight. */
export function formatTime(minutes: number): string {
  const normalized = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const h = Math.floor(normalized / 60).toString().padStart(2, '0')
  const m = Math.floor(normalized % 60).toString().padStart(2, '0')
  return `${h}:${m}`
}

export function toTimedTasks(tasks: BoardTask[]): TimedTask[] {
  return tasks.map((task) => ({
    id: task.id,
    start: parseTime(task.startTime),
    duration: task.durationMinutes,
    overlay: task.overlay,
  }))
}

/** The 3-task cap, checked on the tasks the drag changes. */
export function breaksCap(timed: TimedTask[], positions: Map<string | undefined, Position>): boolean {
  const changed = new Set<string | undefined>()
  const next = timed.map((task) => {
    const position = positions.get(task.id)
    if (!position) return task
    if (position.start !== task.start || position.duration !== task.duration) changed.add(task.id)
    return { ...task, ...position }
  })
  return breaksOverlapCap(next, changed)
}

/** Push mode hit the end of the day: the dragged task is shown less far than the pointer asked (move down or grow). */
export function ranOutOfRoom(drag: DragChange, shown: Position | undefined): boolean {
  if (!shown) return false
  return drag.mode === 'move'
    ? drag.liveStart > drag.originalStart && shown.start < drag.liveStart
    : shown.duration < drag.liveDuration
}

/** The dragged task plus every task Push mode moved, in the shape the save takes. */
export function dropUpdates(tasks: BoardTask[], positions: Map<string | undefined, Position>): BoardTask[] {
  return tasks
    .filter((task) => positions.has(task.id))
    .map((task) => {
      const position = positions.get(task.id)!
      return {
        id: task.id,
        name: task.name,
        description: task.description,
        color: task.color,
        startTime: formatTime(position.start),
        durationMinutes: position.duration,
        completed: task.completed,
      }
    })
}
