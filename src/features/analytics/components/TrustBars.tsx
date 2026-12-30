import type { TrustBar } from '../utils/analyticsStory.ts'
import styles from './TrustBars.module.css'

/** How much the figures below have to go on. The count says what the bar shows. */
function TrustBars({ bars }: { bars: TrustBar[] }) {
  return (
    <ul className={styles.list}>
      {bars.map((bar) => (
        <li key={bar.label} className={styles.row}>
          <span>{bar.label}</span>
          <span className={styles.track} aria-hidden="true">
            <span style={{ width: `${(100 * bar.value) / bar.total}%` }} />
          </span>
          <span className={styles.count}>{bar.count}</span>
        </li>
      ))}
    </ul>
  )
}

export default TrustBars
