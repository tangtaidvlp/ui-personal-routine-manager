import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import { OPEN_VIEWS, type TodoSort, type TodoView } from '../utils/todoViews.ts'
import styles from './TodoToolbar.module.css'

export type PageView = TodoView | 'DONE'

export type TodoFilters = { query: string; categoryId: string; sort: TodoSort }

type TodoToolbarProps = {
  view: PageView
  counts: Record<TodoView, number>
  filters: TodoFilters
  categories: TaskCategory[]
  onViewChange: (view: PageView) => void
  onFiltersChange: (filters: TodoFilters) => void
}

/** View buttons; search, category and sort for the open views. */
function TodoToolbar({ view, counts, filters, categories, onViewChange, onFiltersChange }: TodoToolbarProps) {
  const views: { id: PageView; label: string; count?: number }[] = [
    ...OPEN_VIEWS.map((item) => ({ ...item, count: counts[item.id] })),
    { id: 'DONE', label: 'Done' },
  ]

  return (
    <>
      <div className={styles.views} role="group" aria-label="Views">
        {views.map(({ id, label, count }) => (
          <button key={id} type="button" className={view === id ? 'ui-btn is-active' : 'ui-btn'} aria-pressed={view === id} onClick={() => onViewChange(id)}>
            {label}
            {count === undefined ? null : <span className={styles.count}>{count}</span>}
          </button>
        ))}
      </div>
      {view === 'DONE' ? null : (
        <div className={styles.filters}>
          <label className={styles.field}>
            <span>Search</span>
            <input type="search" className={styles.control} value={filters.query} onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })} />
          </label>
          <label className={styles.field}>
            <span>Category</span>
            <select className={styles.control} value={filters.categoryId} onChange={(event) => onFiltersChange({ ...filters, categoryId: event.target.value })}>
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            <span>Sort by</span>
            <select className={styles.control} value={filters.sort} onChange={(event) => onFiltersChange({ ...filters, sort: event.target.value as TodoSort })}>
              <option value="due">Due date</option>
              <option value="priority">Priority</option>
              <option value="created">Created</option>
              <option value="title">Title</option>
            </select>
          </label>
        </div>
      )}
    </>
  )
}

export default TodoToolbar
