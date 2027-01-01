import { useState } from 'react'
import { useMediaQuery } from '../../../hooks/useMediaQuery.ts'
import { formatClock, parseClock } from '../utils/clockText.ts'
import TimePopupField from './TimePopupField.tsx'
import styles from './TimeField.module.css'

const TOUCH_QUERY = '(pointer: coarse)'
const MINUTES_PER_DAY = 1440

export type TimeFieldProps = {
  label: string
  /** Minutes from 00:00; past 1440 is the next day. */
  value: number
  /** The earliest time that can be picked. */
  min?: number
  allowsMidnightEnd?: boolean
  onChange: (minutes: number) => void
}

/** A 24-hour time: the system's own picker on touch devices, a floating one elsewhere (F046). */
function TimeField(props: TimeFieldProps) {
  const isTouch = useMediaQuery(TOUCH_QUERY)
  return isTouch ? <SystemTimeField {...props} /> : <TimePopupField {...props} />
}

/** An invisible native input over our own text, which stays 24-hour whatever the device's language. */
function SystemTimeField({ label, value, min = 0, allowsMidnightEnd = false, onChange }: TimeFieldProps) {
  // Kept while picking: the iOS wheel reports every time it passes, also ones that can't be used.
  const [draft, setDraft] = useState<string | null>(null)

  const handleChange = (text: string) => {
    setDraft(text)
    const picked = parseClock(text)
    if (picked === null) return
    // System pickers have no 24:00: midnight as an end is the end of the day.
    const minutes = allowsMidnightEnd && picked === 0 ? MINUTES_PER_DAY : picked
    if (minutes >= min) onChange(minutes)
  }

  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <span className={styles.time} aria-hidden="true">
        {formatClock(value)}
      </span>
      <input
        type="time"
        className={styles.systemInput}
        value={draft ?? formatClock(value % MINUTES_PER_DAY)}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={() => setDraft(null)}
      />
    </label>
  )
}

export default TimeField
