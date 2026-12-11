import type { AnalyticsDay, CategoryTotal } from '../types/analytics.ts'
import { parseDateInputValue } from '../../daily/utils/dateInput.ts'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import { formatHours } from '../utils/categoryTime.ts'
import styles from './Analytics.module.css'

const dayLabel = (date: string) => parseDateInputValue(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

/** Stacked category minutes per finished day plus range totals; the totals list is the accessible text. */
function CategoryTime({ totals, days }: { totals: CategoryTotal[]; days: AnalyticsDay[] }) {
  const { palette } = usePalette()
  if (totals.length === 0) return null
  // Uncategorised (null colour) resolves to no variables, so it keeps the neutral CSS default.
  const colors = new Map(totals.map((total) => [total.categoryId, resolveTaskColor(total.color, palette)]))
  const names = new Map(totals.map((total) => [total.categoryId, total.name]))
  const dayMinutes = (day: AnalyticsDay) => (day.categories ?? []).reduce((sum, category) => sum + category.minutes, 0)
  const max = Math.max(1, ...days.map(dayMinutes))
  const dense = days.length > 7
  return (
    <section className={`ui-card ${styles.card}`}>
      <h2>Where your time went</h2>
      <div className={styles.bars} aria-hidden="true">
        {days.map((day, index) => (
          <div
            key={day.date}
            className={styles.bar}
            title={`${dayLabel(day.date)}: ${(day.categories ?? []).map((category) => `${names.get(category.categoryId) ?? 'Uncategorised'} ${formatHours(category.minutes)}`).join(', ') || 'no time'}`}
          >
            <div className={styles.stack} style={{ height: `${(dayMinutes(day) / max) * 100}%` }}>
              {(day.categories ?? []).map((category) => (
                <span key={category.categoryId ?? 'none'} className={styles.seg} style={{ flex: category.minutes, ...colors.get(category.categoryId) }} />
              ))}
            </div>
            <span className={styles.label}>{!dense || index % 5 === 0 ? parseDateInputValue(day.date).toLocaleDateString('en-GB', dense ? { day: 'numeric', month: 'short' } : { weekday: 'short' }) : ''}</span>
          </div>
        ))}
      </div>
      <ul className={styles.legend}>
        {totals.map((total) => (
          <li key={total.categoryId ?? 'none'}>
            <span className={`${styles.swatch} ${styles.seg}`} style={colors.get(total.categoryId)} />
            {total.name}: {formatHours(total.minutes)}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default CategoryTime
