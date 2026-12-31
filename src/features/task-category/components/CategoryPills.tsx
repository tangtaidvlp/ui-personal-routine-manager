import { useId, type CSSProperties } from 'react'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import type { TaskCategory } from '../types/taskCategory.ts'
import styles from './CategoryPills.module.css'

type CategoryPillsProps = {
  categories: TaskCategory[]
  /** Category id; empty = no category. */
  value: string
  onChange: (categoryId: string) => void
}

/** "Category" radio group: equal buttons in their category's colour, "No category" last (F026, rules §2). */
function CategoryPills({ categories, value, onChange }: CategoryPillsProps) {
  const group = useId()
  const { palette } = usePalette()
  const options = [
    ...categories.map(({ id, name, color }) => ({ id, name, colors: resolveTaskColor(color, palette) })),
    // Pale like the grey entry; its picked shade is its own.
    { id: '', name: 'No category', colors: { ...resolveTaskColor('grey', palette), '--task-solid': 'var(--color-category-picked-none)' } },
  ]

  return (
    <fieldset className={styles.categories}>
      <legend className={styles.legend}>Category</legend>
      <div className={styles.pills}>
        {options.map((category) => (
          <label key={category.id} className={styles.pill} style={category.colors as CSSProperties}>
            <input type="radio" name={group} className={styles.pillInput} checked={value === category.id} onChange={() => onChange(category.id)} />
            <span>{category.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default CategoryPills
