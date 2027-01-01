import { useEffect, useRef, type Ref } from 'react'
import { formatClock } from '../utils/clockText.ts'
import styles from './TimeField.module.css'

const MINUTES = Array.from({ length: 60 }, (_, minute) => minute)

type ClockColumnProps = {
  legend: string
  options: number[]
  value: number
  isDisabled: (option: number) => boolean
  onPick: (option: number) => void
}

function ClockColumn({ legend, options, value, isDisabled, onPick }: ClockColumnProps) {
  const listRef = useRef<HTMLDivElement>(null)

  // Scrolls only this list: scrollIntoView would move the dialog too.
  useEffect(() => {
    const list = listRef.current
    const picked = list?.querySelector('input:checked')?.parentElement
    if (!list || !picked) return
    const isVisible = picked.offsetTop >= list.scrollTop && picked.offsetTop + picked.offsetHeight <= list.scrollTop + list.clientHeight
    if (!isVisible) list.scrollTop = picked.offsetTop - (list.clientHeight - picked.offsetHeight) / 2
  }, [value])

  return (
    <fieldset className={styles.column}>
      <legend className={styles.legend}>{legend}</legend>
      <div ref={listRef} className={styles.options}>
        {options.map((option) => (
          <label key={option} className={styles.option}>
            <input type="radio" className={styles.optionInput} checked={option === value} disabled={isDisabled(option)} onChange={() => onPick(option)} />
            <span>{String(option).padStart(2, '0')}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

type TimeFieldProps = {
  /** Shown inside the field; with the time it is the button's name. */
  label: string
  /** Minutes from 00:00; past 1440 is the next day. */
  value: number
  /** The earliest time that can be picked. */
  min?: number
  allowsMidnightEnd?: boolean
  isOpen: boolean
  onToggle: () => void
  onChange: (minutes: number) => void
  buttonRef?: Ref<HTMLButtonElement>
}

/** A 24-hour time picker: the field opens an hour and a minute column. Its parent is a grid; the columns take a full row. */
function TimeField({ label, value, min = 0, allowsMidnightEnd = false, isOpen, onToggle, onChange, buttonRef }: TimeFieldProps) {
  const time = formatClock(value)
  const [hour, minute] = time.split(':').map(Number)
  const last = allowsMidnightEnd ? 1440 : 1439
  const hours = Array.from({ length: allowsMidnightEnd ? 25 : 24 }, (_, option) => option)
  const pick = (minutes: number) => onChange(Math.min(Math.max(minutes, min), last))

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={styles.field}
        aria-expanded={isOpen}
        onClick={(event) => {
          // Safari doesn't focus a tapped button, so the phone keyboard would stay over the columns.
          event.currentTarget.focus()
          onToggle()
        }}
      >
        <span className={styles.label}>{label}</span>{' '}
        <span className={styles.time}>{time}</span>
      </button>
      {isOpen ? (
        <div role="group" aria-label={label} className={styles.picker}>
          <ClockColumn legend="Hour" options={hours} value={hour} isDisabled={(option) => option * 60 + 59 < min} onPick={(option) => pick(option * 60 + minute)} />
          <ClockColumn
            legend="Minute"
            options={MINUTES}
            value={minute}
            isDisabled={(option) => hour * 60 + option < min || hour * 60 + option > last}
            onPick={(option) => pick(hour * 60 + option)}
          />
        </div>
      ) : null}
    </>
  )
}

export default TimeField
