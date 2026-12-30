import { useState, type Ref } from 'react'
import { formatClock, parseClock } from '../utils/clockText.ts'
import styles from './TimeField.module.css'

type TimeFieldProps = {
  /** Shown inside the field. */
  label: string
  accessibleName: string
  /** Minutes from 00:00. */
  value: number
  allowsMidnightEnd?: boolean
  /** Every readable time typed. */
  onChange: (minutes: number) => void
  /** Four digits typed: the field is full. */
  onFilled?: () => void
  inputRef?: Ref<HTMLInputElement>
}

/** A 24-hour time typed on a number keyboard. What can't be read is dropped on leaving the field. */
function TimeField({ label, accessibleName, value, allowsMidnightEnd, onChange, onFilled, inputRef }: TimeFieldProps) {
  const [typed, setTyped] = useState<string | null>(null)

  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        maxLength={5}
        aria-label={accessibleName}
        className={styles.input}
        value={typed ?? formatClock(value)}
        onFocus={(event) => event.target.select()}
        onBlur={() => setTyped(null)}
        onChange={(event) => {
          const text = event.target.value
          setTyped(text)
          const minutes = parseClock(text, { allowsMidnightEnd })
          if (minutes === null) return
          onChange(minutes)
          if (/^\d{4}$/.test(text)) onFilled?.()
        }}
      />
    </label>
  )
}

export default TimeField
