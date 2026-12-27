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

/** "Category" radio group of pills, "No category" first, each tinted with its palette colour (F026). */
function CategoryPills({ categories, value, onChange }: CategoryPillsProps) {
  const group = useId()
  const { palette } = usePalette()

  return (
    <fieldset className={`ob-modal-field ${styles.categories}`}>
      <legend>Category</legend>
      <div className={styles.pills}>
        {[{ id: '', name: 'No category', color: null }, ...categories].map((category) => (
          <label key={category.id} className={styles.pill} style={resolveTaskColor(category.color, palette) as CSSProperties} title={category.name}>
            <input type="radio" name={group} className={styles.pillInput} checked={value === category.id} onChange={() => onChange(category.id)} />
            <span className={styles.pillText}>{category.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default CategoryPills
