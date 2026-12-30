import PageSection from '../../../components/PageSection.tsx'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import type { AnalyticsStory } from '../utils/analyticsStory.ts'
import DayColumns from './DayColumns.tsx'
import styles from './TimeSection.module.css'

/** Done minutes split by category, each in its own colour, with the totals below. */
function TimeSection({ time }: { time: NonNullable<AnalyticsStory['time']> }) {
  const { palette } = usePalette()
  // No category (null colour) resolves to no variables, so it keeps the neutral default.
  const colors = new Map(time.categories.map((category) => [category.id, resolveTaskColor(category.color, palette)]))
  return (
    <PageSection title="Where your time went" note={time.note}>
      <DayColumns columns={time.columns} partProps={(id) => ({ className: styles.category, style: colors.get(id) })} />
      <ul className={styles.legend}>
        {time.categories.map((category) => (
          <li key={category.id ?? 'none'}>
            <span className={`${styles.swatch} ${styles.category}`} style={colors.get(category.id)} aria-hidden="true" />
            <span className={styles.name}>{category.name}</span>
            <span>{category.time}</span>
          </li>
        ))}
      </ul>
    </PageSection>
  )
}

export default TimeSection
