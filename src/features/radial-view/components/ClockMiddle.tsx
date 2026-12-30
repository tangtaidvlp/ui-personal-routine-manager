import { formatDuration } from '../../../utils/formatDuration.ts'
import { formatClockTime } from '../utils/radialGeometry.ts'
import styles from './ClockMiddle.module.css'

const DETAILS_FROM_RADIUS = 64 // disc radius needed for the "until" line under the pill

type TimedTask = { task: { name: string }; start: number; duration: number }

type ClockMiddleProps = {
  cx: number
  cy: number
  discRadius: number
  /** Minutes since midnight; absent = setup board, which shows only the number of tasks. */
  currentTime?: number
  taskCount: number
  current: TimedTask | null
  minutesLeft: number
  next: TimedTask | null
}

/** What the clock's centre disc says: the time, the current task or "Free time", and until when. */
function ClockMiddle({ cx, cy, discRadius, currentTime, taskCount, current, minutesLeft, next }: ClockMiddleProps) {
  const live = currentTime !== undefined
  const pill = !live ? `${taskCount} ${taskCount === 1 ? 'task' : 'tasks'}` : (current?.task.name ?? 'Free time')
  const note = current
    ? `Until ${formatClockTime(current.start + current.duration)} · ${formatDuration(minutesLeft)} left`
    : next
      ? `Next: ${next.task.name} at ${formatClockTime(next.start)}`
      : null

  return (
    <div className={styles.middle} style={{ left: cx, top: cy, width: 2 * discRadius, height: 2 * discRadius }} data-radial-middle>
      {live ? (
        <span className={styles.time} style={{ fontSize: Math.max(18, Math.min(discRadius * 0.44, 56)) }}>
          {formatClockTime(currentTime)}
        </span>
      ) : null}
      <span className={styles.pill} data-current={current ? '' : undefined}>
        {pill}
      </span>
      {live && note && discRadius >= DETAILS_FROM_RADIUS ? <span className={styles.note}>{note}</span> : null}
    </div>
  )
}

export default ClockMiddle
