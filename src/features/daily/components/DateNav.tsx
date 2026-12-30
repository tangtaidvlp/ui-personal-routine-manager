import { useRef, type ReactNode } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '../../../components/icons/index.ts'
import { parseDateInputValue } from '../utils/dateInput.ts'
import styles from './DateNav.module.css'

type Length = 'long' | 'short'

/** "Thursday, 31 December"; the weekday, month and year as asked. */
const headingDate = (day: Date, weekday: Length, month: Length, year?: 'numeric') =>
  `${day.toLocaleDateString('en-GB', { weekday })}, ${day.toLocaleDateString('en-GB', { day: 'numeric', month, year })}`

type DateNavProps = {
  /** `yyyy-MM-dd` */
  date: string
  isToday: boolean
  onShift: (deltaDays: number) => void
  onPick: (date: string) => void
  /** Absent = no "Today" button here (phones show their own). */
  onToday?: () => void
  /** Extra content after the buttons. */
  children?: ReactNode
}

/** Date (click to pick) / previous / next, and "Today" while another day shows. */
function DateNav({ date, isToday, onShift, onPick, onToday, children }: DateNavProps) {
  const dateInputRef = useRef<HTMLInputElement>(null)
  const day = parseDateInputValue(date)

  const openDatePicker = () => {
    const input = dateInputRef.current
    if (!input) return
    if (typeof input.showPicker === 'function') {
      try {
        input.showPicker()
        return
      } catch {
        // Some browsers refuse showPicker outside a direct gesture; fall back to focus.
      }
    }
    input.focus()
  }

  return (
    <div className={styles.row}>
      <div className={styles.heading}>
        <h1>
          <button type="button" className={styles.trigger} onClick={openDatePicker} aria-label="Pick a date" title={headingDate(day, 'long', 'long', 'numeric')}>
            <span className={styles.long}>{headingDate(day, 'long', 'long')}</span>
            <span className={styles.short}>{headingDate(day, 'long', 'short')}</span>
            <span className={styles.tiny}>{headingDate(day, 'short', 'short')}</span>
          </button>
        </h1>
        <input
          ref={dateInputRef}
          type="date"
          className={styles.input}
          value={date}
          onChange={(event) => event.target.value && onPick(event.target.value)}
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>
      <div className={styles.arrows}>
        <button type="button" className={styles.arrow} onClick={() => onShift(-1)} aria-label="Previous day">
          <ChevronLeftIcon size={20} />
        </button>
        <button type="button" className={styles.arrow} onClick={() => onShift(1)} aria-label="Next day">
          <ChevronRightIcon size={20} />
        </button>
      </div>
      {onToday && !isToday ? (
        <button type="button" className={styles.today} onClick={onToday}>
          Today
        </button>
      ) : null}
      {children}
    </div>
  )
}

export default DateNav
