import { contrastRatio } from '../../../styles/contrast.ts'
import { formatDuration } from '../../../utils/formatDuration.ts'
import { formatTime } from './dragSession.ts'

/** Name over time, both on one line, or one line in small text (F034 R1). */
export type TaskLayout = 'two' | 'one' | 'small'

const TWO_ROWS_FROM_PX = 58
const SMALL_TEXT_UNDER_PX = 24

export function taskLayout(heightPx: number): TaskLayout {
  if (heightPx >= TWO_ROWS_FROM_PX) return 'two'
  return heightPx >= SMALL_TEXT_UNDER_PX ? 'one' : 'small'
}

type TaskTime = {
  start: number
  duration: number
  /** Set only for the task happening now. */
  minutesLeft?: number
  isPhone: boolean
  layout: TaskLayout
}

export function taskTimeText({ start, duration, minutesLeft, isPhone, layout }: TaskTime): string {
  const range = `${formatTime(start)} to ${formatTime(start + duration)}`
  const left = minutesLeft === undefined ? null : `${formatDuration(minutesLeft)} left`
  if (!isPhone) return left ? `${range}, ${left}` : range
  return left ?? (layout === 'two' ? range : formatDuration(duration))
}

/** The tick on a done task is white, unless white is hard to see on the accent (F034 R3). */
export function needsInkTick(accent: string): boolean {
  return contrastRatio('fff', accent) < 3
}
