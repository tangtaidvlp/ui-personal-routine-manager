import type { AnalyticsDay } from '../types/analytics.ts'
import { parseDateInputValue } from '../../daily/utils/dateInput.ts'
import styles from './Analytics.module.css'

const dayLabel = (date: string) => parseDateInputValue(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

/** Stacked bars per finished day: done at the bottom, dropped on top, no-plan as a thin line. */
function DayBars({ days }: { days: AnalyticsDay[] }) {
  const max = Math.max(1, ...days.map((day) => day.done + day.dropped))
  const dense = days.length > 7
  return (
    <section className={`ui-card ${styles.card}`}>
      <h2>Day by day</h2>
      <div className={styles.bars}>
        {days.map((day, index) => (
          <div
            key={day.date}
            className={styles.bar}
            title={day.status === 'NO_PLAN' ? `${dayLabel(day.date)}: no plan` : `${dayLabel(day.date)}: ${day.done} done, ${day.dropped} dropped`}
          >
            {day.status === 'NO_PLAN' ? (
              <span className={styles.noPlan} />
            ) : (
              <div className={styles.stack} style={{ height: `${((day.done + day.dropped) / max) * 100}%` }}>
                <span className={styles.dropped} style={{ flex: day.dropped }} />
                <span className={styles.done} style={{ flex: day.done }} />
              </div>
            )}
            <span className={styles.label}>{!dense || index % 5 === 0 ? parseDateInputValue(day.date).toLocaleDateString('en-GB', dense ? { day: 'numeric', month: 'short' } : { weekday: 'short' }) : ''}</span>
          </div>
        ))}
      </div>
      <ul className={styles.legend}>
        <li><span className={`${styles.swatch} ${styles.done}`} />Done</li>
        <li><span className={`${styles.swatch} ${styles.dropped}`} />Dropped</li>
        <li><span className={`${styles.swatch} ${styles.noPlan}`} />No plan</li>
      </ul>
    </section>
  )
}

export default DayBars
