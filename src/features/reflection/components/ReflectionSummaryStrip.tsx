import type { ComparisonItem, ReflectionView } from '../types/reflection.ts'
import { formatDuration } from '../../../utils/formatDuration.ts'
import { formatDifference } from '../utils/formatDifference.ts'
import { STATUS_CLASS, STATUS_LABEL } from './statusLabels.ts'
import styles from './ReflectionSummaryStrip.module.css'

function timeRange(ref: { startTime: string; durationMinutes: number }): string {
  return `${ref.startTime} · ${formatDuration(ref.durationMinutes)}`
}

function ItemRow({ item }: { item: ComparisonItem }) {
  const name = item.actual?.name ?? item.planned?.name ?? ''
  const renamed = item.planned && item.actual && item.planned.name !== item.actual.name
  return (
    <li className={styles.item}>
      <span className={STATUS_CLASS[item.status]}>{STATUS_LABEL[item.status]}</span>
      <span className={styles.itemName}>
        {name}
        {renamed ? <span className={styles.itemSub}> (planned as {item.planned!.name})</span> : null}
      </span>
      <span className={styles.itemTimes}>
        {item.planned ? <span>Plan {timeRange(item.planned)}</span> : null}
        {item.actual && item.status !== 'AS_PLANNED' ? <span>Real {timeRange(item.actual)}</span> : null}
      </span>
    </li>
  )
}

/**
 * F007 FR-012b / FR-014: plan vs reality on one line (totals, difference, the four groups),
 * with the task-by-task breakdown collapsed underneath.
 */
function ReflectionSummaryStrip({ view }: { view: ReflectionView }) {
  const { comparison } = view
  const { counts } = comparison

  return (
    <section className={styles.strip} aria-label="Plan vs reality">
      <div className={styles.stripLine}>
        <p className={styles.totals}>
          <span className={styles.totalLabel}>Planned</span>
          <strong>{formatDuration(comparison.plannedMinutes)}</strong>
          <span className={styles.arrow} aria-hidden="true">→</span>
          <span className={styles.totalLabel}>Reality</span>
          <strong>{formatDuration(comparison.actualMinutes)}</strong>
          <span className={styles.totalSub}>({formatDifference(comparison.actualMinutes, comparison.plannedMinutes)})</span>
        </p>
        <ul className={styles.counts} aria-label="Task summary">
          <li><span className={STATUS_CLASS.AS_PLANNED}>{counts.asPlanned} as planned</span></li>
          <li><span className={STATUS_CLASS.CHANGED}>{counts.changed} changed</span></li>
          <li><span className={STATUS_CLASS.SKIPPED}>{counts.skipped} skipped</span></li>
          <li><span className={STATUS_CLASS.UNPLANNED}>{counts.unplanned} unplanned</span></li>
        </ul>
        {comparison.items.length > 0 ? (
          <details className={styles.details}>
            <summary>Task by task</summary>
            <ul className={styles.items}>
              {comparison.items.map((item, index) => (
                <ItemRow key={item.actual?.id ?? item.planned?.id ?? index} item={item} />
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </section>
  )
}

export default ReflectionSummaryStrip
