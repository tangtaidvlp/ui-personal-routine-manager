import type { Analytics, WeekdayRate } from '../types/analytics.ts'
import styles from './Analytics.module.css'

const weekday = ({ day, completionRate }: WeekdayRate) => `${day.charAt(0)}${day.slice(1).toLowerCase()}, ${completionRate}%`

function Highlights({ data }: { data: Analytics }) {
  const { mostDropped, alwaysDone, bestWeekday, hardestWeekday } = data
  return (
    <>
      <div className={styles.grid}>
        <section className={`ui-card ${styles.card}`}>
          <h2>Most dropped</h2>
          {mostDropped.length === 0 ? <span className={styles.muted}>Nothing repeatedly dropped.</span> : (
            <ul className={styles.list}>
              {mostDropped.map((item) => (
                <li key={item.name}>
                  <strong>{item.name}</strong>
                  <span className={styles.muted}>dropped {item.dropped} of {item.planned} days</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={`ui-card ${styles.card}`}>
          <h2>Always done</h2>
          {alwaysDone.length === 0 ? <span className={styles.muted}>Nothing yet.</span> : (
            <ul className={styles.list}>
              {alwaysDone.map((item) => (
                <li key={item.name}>
                  <strong>{item.name}</strong>
                  <span className={styles.muted}>{item.planned} of {item.planned} days</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {bestWeekday && hardestWeekday ? (
        <div className={styles.grid}>
          <section className={`ui-card ${styles.card}`}>
            <h2>Best weekday</h2>
            <span className={styles.value}>{weekday(bestWeekday)}</span>
          </section>
          <section className={`ui-card ${styles.card}`}>
            <h2>Hardest weekday</h2>
            <span className={styles.value}>{weekday(hardestWeekday)}</span>
          </section>
        </div>
      ) : null}
    </>
  )
}

export default Highlights
