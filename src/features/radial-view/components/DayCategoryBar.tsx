import type { CSSProperties } from 'react'
import { formatHours } from '../../analytics/utils/categoryTime.ts'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import type { BoardTask } from '../../board/types/board.ts'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import { dayCategoryShare } from '../utils/dayCategoryShare.ts'
import styles from './DayCategoryBar.module.css'

// Below these shares the text no longer fits inside its segment.
const SEG_TEXT_MIN_SHARE = 0.08
const FREE_TEXT_MIN_SHARE = 0.15

type Props = { tasks: BoardTask[]; categories?: TaskCategory[] }

/** F027: how the day's planned time splits by category, like a storage bar. */
function DayCategoryBar({ tasks, categories }: Props) {
  const { palette } = usePalette()
  const { shares, plannedMinutes, freeMinutes, scaleMinutes } = dayCategoryShare(tasks, categories)
  const summary = plannedMinutes > 1440 ? `${formatHours(plannedMinutes)} planned` : `${formatHours(plannedMinutes)} of 24 h planned`
  const free = `${formatHours(freeMinutes)} free`
  const barLabel = [...shares.map((s) => `${s.name} ${formatHours(s.minutes)}`), free].join(', ')

  return (
    <div className={`ui-card ${styles.card}`}>
      <div className={styles.head}>
        <h3 className={styles.title}>Day overview</h3>
        <span className={styles.summary}>{summary}</span>
      </div>
      <div className={styles.bar} role="img" aria-label={barLabel}>
        {shares.map((share) => (
          <span
            key={share.categoryId ?? 'none'}
            className={`${styles.seg} ${share.color ? styles.colored : styles.neutral}`}
            style={{ flexGrow: share.minutes, ...resolveTaskColor(share.color, palette) } as CSSProperties}
            title={`${share.name} · ${formatHours(share.minutes)} · ${Math.round(share.percent)}%`}
          >
            {share.minutes / scaleMinutes >= SEG_TEXT_MIN_SHARE ? formatHours(share.minutes) : null}
          </span>
        ))}
        {freeMinutes > 0 ? (
          <span className={`${styles.seg} ${styles.free}`} style={{ flexGrow: freeMinutes }}>
            {freeMinutes / scaleMinutes >= FREE_TEXT_MIN_SHARE ? free : null}
          </span>
        ) : null}
      </div>
      {shares.length > 0 ? (
        <ul className={styles.legend}>
          {shares.map((share) => (
            <li key={share.categoryId ?? 'none'} className={styles.item}>
              <span
                className={`${styles.dot} ${share.color ? styles.colored : styles.neutral}`}
                style={resolveTaskColor(share.color, palette) as CSSProperties}
              />
              {share.name}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export default DayCategoryBar
