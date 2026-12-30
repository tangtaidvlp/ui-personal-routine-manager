import { annulusPath, arcPath, minutesToAngle, pointAt } from '../utils/radialGeometry.ts'
import { MoonIcon, SunIcon } from './DayNightIcons.tsx'
import styles from './ClockFace.module.css'

const ALL_NUMBERS_FROM_RADIUS = 80
const MINOR_TICKS_FROM_RADIUS = 90
const MIN_BAND_FOR_ICONS = 22 // day/night band width needed for the sun and moon
const MIN_BAND_FOR_LABELS = 36 // ... and for "NIGHT" / "DAY" under them

type Circle = { cx: number; cy: number; radius: number }

type ClockFaceProps = Circle & {
  /** Width of the task track inside the radius. */
  track: number
  discRadius: number
}

/** The fixed part of the 24h clock: night half (18:00–06:00, left), day half, the task track, ticks and hour numbers. */
function ClockFace({ cx, cy, radius, track, discRadius }: ClockFaceProps) {
  const bandWidth = radius - track - discRadius
  const showIcons = bandWidth >= MIN_BAND_FOR_ICONS
  const showLabels = bandWidth >= MIN_BAND_FOR_LABELS
  const iconSize = Math.max(14, Math.min(bandWidth * 0.36, 20))
  // Icon and label sit in the middle of their half's band, at 3 and 9 o'clock.
  const night = pointAt(cx, cy, discRadius + bandWidth / 2, 270)
  const day = pointAt(cx, cy, discRadius + bandWidth / 2, 90)
  const iconY = showLabels ? cy - 12 : cy

  const halves = [
    { key: 'night', from: 18 * 60, band: styles.nightBand, track: styles.nightTrack },
    { key: 'day', from: 6 * 60, band: styles.dayBand, track: styles.dayTrack },
  ]

  return (
    <g>
      {halves.map((half) => (
        <g key={half.key}>
          <path className={half.band} d={annulusPath(cx, cy, discRadius, radius - track, minutesToAngle(half.from), 180)} />
          <path className={half.track} d={arcPath(cx, cy, radius - track / 2, minutesToAngle(half.from), 180)} strokeWidth={track} />
        </g>
      ))}
      {showIcons ? (
        <>
          <MoonIcon className={styles.nightInk} x={night.x} y={iconY} size={iconSize} />
          <SunIcon className={styles.dayInk} x={day.x} y={iconY} size={iconSize} />
        </>
      ) : null}
      {showLabels ? (
        <>
          <text className={`${styles.halfLabel} ${styles.nightInk}`} x={night.x} y={cy + 11} textAnchor="middle" dominantBaseline="central">
            NIGHT
          </text>
          <text className={`${styles.halfLabel} ${styles.dayInk}`} x={day.x} y={cy + 11} textAnchor="middle" dominantBaseline="central">
            DAY
          </text>
        </>
      ) : null}
      {Array.from({ length: 24 }, (_, hour) => {
        const angle = minutesToAngle(hour * 60)
        const major = hour % 6 === 0
        const half = major ? styles.major : hour > 6 && hour < 18 ? styles.day : styles.night
        const tick = (at: number, to: number, className: string) => {
          const from = pointAt(cx, cy, radius + 4, at)
          const end = pointAt(cx, cy, radius + to, at)
          return <line key={at} className={className} x1={from.x} y1={from.y} x2={end.x} y2={end.y} />
        }
        const text = pointAt(cx, cy, radius + 21, angle)
        return (
          <g key={hour} className={half}>
            {radius >= MINOR_TICKS_FROM_RADIUS ? [1, 2, 3].map((quarter) => tick(angle + quarter * 3.75, 6.5, styles.minorTick)) : null}
            {tick(angle, major ? 12 : 9, styles.tick)}
            {major || radius >= ALL_NUMBERS_FROM_RADIUS ? (
              <text className={styles.hour} x={text.x} y={text.y} textAnchor="middle" dominantBaseline="central">
                {hour.toString().padStart(2, '0')}
              </text>
            ) : null}
          </g>
        )
      })}
    </g>
  )
}

/** The red line and knob at the current time. */
export function ClockHand({ cx, cy, radius, track, discRadius, minutes }: ClockFaceProps & { minutes: number }) {
  const angle = minutesToAngle(minutes)
  const from = pointAt(cx, cy, discRadius, angle)
  const to = pointAt(cx, cy, radius + 4, angle)
  const knob = pointAt(cx, cy, radius - track / 2, angle)
  return (
    <g className={styles.hand}>
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
      <circle cx={knob.x} cy={knob.y} r={Math.max(4, Math.min(track * 0.35, 7))} />
    </g>
  )
}

export default ClockFace
