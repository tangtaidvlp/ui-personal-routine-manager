import type { AnalyticsDay } from '../types/analytics.ts'
import { dayLabel, dayMonth, weekday } from '../utils/dayLabel.ts'
import styles from './Analytics.module.css'

/** Stacked bars per finished day: done at the bottom, dropped on top, no-plan as a thin line. */
function DayBars({ days }: { days: AnalyticsDay[] }) {
  const max = Math.max(1, ...days.map((day) => day.done + day.dropped))
  const dense = days.length > 7
  return (
    <section className={`ui-card ${styles.card}`}>
      <h2>How tasks going</h2>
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
            <span className={styles.label}>{dense ? (index % 5 === 0 ? dayMonth(day.date) : '') : <>{weekday(day.date)}<br />{dayMonth(day.date)}</>}</span>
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
