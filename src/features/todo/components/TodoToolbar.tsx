import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import { countActiveFilters, DEFAULT_FILTERS, OPEN_VIEWS, type TodoFilters, type TodoSort, type TodoView } from '../utils/todoViews.ts'
import styles from './TodoToolbar.module.css'

type TodoToolbarProps = {
  id: string
  counts: Record<TodoView, number>
  filters: TodoFilters
  categories: TaskCategory[]
  onFiltersChange: (filters: TodoFilters) => void
}

/** What "Filter" opens: views, search, category and sort of the open to-dos. */
function TodoToolbar({ id, counts, filters, categories, onFiltersChange }: TodoToolbarProps) {
  return (
    <div id={id} className={styles.filters} role="group" aria-label="Filter">
      <div className={`ui-segmented ${styles.views}`} role="group" aria-label="Views">
        {OPEN_VIEWS.map((view) => (
          <button
            key={view.id}
            type="button"
            className={`ui-segmented-btn ${styles.view}`}
            aria-pressed={filters.view === view.id}
            onClick={() => onFiltersChange({ ...filters, view: view.id })}
          >
            {view.label} <span className={styles.count}>{counts[view.id]}</span>
          </button>
        ))}
      </div>
      <div className={styles.fields}>
        <label className={styles.field}>
          <span>Search</span>
          <input type="search" value={filters.query} onChange={(event) => onFiltersChange({ ...filters, query: event.target.value })} />
        </label>
        <label className={styles.field}>
          <span>Category</span>
          <select value={filters.categoryId} onChange={(event) => onFiltersChange({ ...filters, categoryId: event.target.value })}>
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
          <select value={filters.sort} onChange={(event) => onFiltersChange({ ...filters, sort: event.target.value as TodoSort })}>
            <option value="priority">Priority</option>
            <option value="due">Due date</option>
            <option value="created">Created</option>
            <option value="title">Title</option>
          </select>
        </label>
      </div>
      {countActiveFilters(filters) > 0 ? (
        <button type="button" className={`ui-btn ui-btn-ghost ${styles.clear}`} onClick={() => onFiltersChange(DEFAULT_FILTERS)}>
          Clear
        </button>
      ) : null}
    </div>
  )
}

export default TodoToolbar
