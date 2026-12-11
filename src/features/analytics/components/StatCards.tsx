import type { Analytics } from '../types/analytics.ts'
import styles from './Analytics.module.css'

function StatCards({ data, days }: { data: Analytics; days: number }) {
  const delta = data.completionRate !== null && data.previousCompletionRate !== null ? data.completionRate - data.previousCompletionRate : null
  return (
    <div className={styles.grid}>
      <section className={`ui-card ${styles.card}`}>
        <h2>Completion</h2>
        <span className={styles.value}>{data.completionRate === null ? '–' : `${data.completionRate}%`}</span>
        {delta !== null ? (
          <span className={`${styles.muted} ${styles.delta}`} data-up={delta >= 0}>
            {delta >= 0 ? '▲ +' : '▼ '}
            {delta}% vs previous {days} days
          </span>
        ) : null}
      </section>
      <section className={`ui-card ${styles.card}`}>
        <h2>Done · Dropped</h2>
        <span className={styles.value}>
          {data.done} · {data.dropped}
        </span>
        <span className={styles.muted}>{data.noPlanDays} no-plan days, not counted</span>
      </section>
      <section className={`ui-card ${styles.card}`}>
        <h2>App use</h2>
        <span className={styles.value}>
          {data.appUseDays} of {data.finishedDays} days
        </span>
      </section>
    </div>
  )
}

export default StatCards
