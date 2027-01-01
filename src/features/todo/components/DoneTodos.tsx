import type { ReactNode } from 'react'
import { ChevronDownIcon } from '../../../components/icons/index.ts'
import type { useDoneTodos } from '../hooks/useDoneTodos.ts'
import type { Todo } from '../types/todo.ts'
import styles from './DoneTodos.module.css'

type DoneTodosProps = {
  isOpen: boolean
  onToggle: () => void
  done: ReturnType<typeof useDoneTodos>
  renderRow: (todo: Todo) => ReactNode
}

function countText(total: number | null): string {
  if (total === null) return ''
  if (total === 0) return 'Nothing done yet.'
  return total === 1 ? '1 to-do' : `${total} to-dos`
}

/** "Done" and how many there are, under the open list; the heading folds its rows in and out. */
function DoneTodos({ isOpen, onToggle, done, renderRow }: DoneTodosProps) {
  const { todos, hasMore, total, isLoading, hasFailed, showMore, reload } = done

  return (
    <section className={styles.section} aria-label="Done to-dos">
      <h2 className={styles.heading}>
        <button type="button" className={styles.toggle} aria-expanded={isOpen} onClick={onToggle}>
          Done
          <ChevronDownIcon size={18} className={styles.chevron} />
        </button>
      </h2>
      {hasFailed ? (
        <div className={styles.error} role="alert">
          <span>Couldn&apos;t load your done to-dos.</span>
          <button type="button" className="ui-btn" onClick={reload}>
            Retry
          </button>
        </div>
      ) : (
        <p className={styles.count}>{countText(total)}</p>
      )}
      {isOpen && todos.length > 0 ? <ul className={styles.list}>{todos.map(renderRow)}</ul> : null}
      {isOpen && hasMore ? (
        <button type="button" className={`ui-btn ${styles.more}`} onClick={showMore} disabled={isLoading}>
          Show more
        </button>
      ) : null}
    </section>
  )
}

export default DoneTodos
