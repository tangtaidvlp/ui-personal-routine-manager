import type { CSSProperties } from 'react'
import { formatDuration } from '../../../utils/formatDuration.ts'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import type { BoardTask } from '../types/board.ts'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import { dayCategoryShare } from '../utils/dayCategoryShare.ts'
import styles from './DayCategoryBar.module.css'

type Props = { tasks: BoardTask[]; categories?: TaskCategory[] }

/** F027: how the day's planned time splits by category, like a storage bar. */
function DayCategoryBar({ tasks, categories }: Props) {
  const { palette } = usePalette()
  const { shares, freeMinutes } = dayCategoryShare(tasks, categories)
  const freeLength = formatDuration(freeMinutes)
  const free = `${freeLength} free`
  const barLabel = [...shares.map((s) => `${s.name} ${formatDuration(s.minutes)}`), free].join(', ')

  return (
    <div className={styles.overview}>
      <div
        className={styles.bar}
        data-usage-bar
        role="img"
        aria-label={barLabel}
        style={{ '--parts': shares.length + (freeMinutes > 0 ? 1 : 0) } as CSSProperties}
      >
        {shares.map((share) => (
          <span
            key={share.categoryId ?? 'none'}
            className={`${styles.seg} ${share.color ? styles.colored : styles.neutral}`}
            style={{ flexGrow: share.minutes, ...resolveTaskColor(share.color, palette) } as CSSProperties}
            title={`${share.name} · ${formatDuration(share.minutes)} · ${Math.round(share.percent)}%`}
          >
            {formatDuration(share.minutes)}
          </span>
        ))}
        {freeMinutes > 0 ? (
          <span className={`${styles.seg} ${styles.free}`} style={{ flexGrow: freeMinutes }} title={free}>
            {freeLength}
            <span className={styles.freeWord}> free</span>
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
