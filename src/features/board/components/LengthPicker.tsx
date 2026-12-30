import { useEffect, useRef, useState } from 'react'
import { formatDuration } from '../../../utils/formatDuration.ts'
import styles from './LengthPicker.module.css'

type LengthPickerProps = {
  /** Minutes; null = none picked (only with `onClear`). */
  value: number | null
  onChange: (minutes: number) => void
  /** An optional length: pressing the picked quick pick clears it. */
  onClear?: () => void
}

const QUICK_PICKS = [15, 30, 45, 60]
const MAX_MINUTES = 1440

/** Quick picks plus Custom, which shows any other length, so something is always picked (rules §12). */
function LengthPicker({ value, onChange, onClear }: LengthPickerProps) {
  const [typed, setTyped] = useState<string | null>(null)
  const customRef = useRef<HTMLButtonElement>(null)
  const returnsFocusRef = useRef(false)
  const isCustom = value !== null && !QUICK_PICKS.includes(value)

  useEffect(() => {
    if (typed === null && returnsFocusRef.current) customRef.current?.focus()
    returnsFocusRef.current = false
  }, [typed])

  return (
    <div className={styles.row}>
      <div className={`ui-segmented ${styles.picks}`} role="group" aria-label="How long">
        {QUICK_PICKS.map((minutes) => (
          <button key={minutes} type="button" className={`ui-segmented-btn ${styles.pick}`} aria-pressed={value === minutes} onClick={() => (value === minutes && onClear ? onClear() : onChange(minutes))}>
            {formatDuration(minutes)}
          </button>
        ))}
      </div>
      {typed === null ? (
        <button
          ref={customRef}
          type="button"
          className={styles.custom}
          aria-pressed={isCustom}
          aria-label={isCustom ? `Custom length, ${formatDuration(value)}` : 'Custom length'}
          onClick={() => setTyped('')}
        >
          {isCustom ? formatDuration(value) : 'Custom'}
        </button>
      ) : (
        <input
          type="text"
          inputMode="numeric"
          autoFocus
          aria-label="Length in minutes"
          placeholder="Minutes"
          className={styles.minutes}
          value={typed}
          onBlur={() => setTyped(null)}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, '').slice(0, 4)
            setTyped(digits)
            const minutes = Number(digits)
            if (minutes >= 1 && minutes <= MAX_MINUTES) onChange(minutes)
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== 'Escape') return
            // Closes this field only: neither saves nor closes the dialog.
            event.preventDefault()
            event.stopPropagation()
            returnsFocusRef.current = true
            setTyped(null)
          }}
        />
      )}
    </div>
  )
}

export default LengthPicker
