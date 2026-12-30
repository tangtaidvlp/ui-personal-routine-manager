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

/** "Done", folded under the open list. Its count is known once it has been loaded. */
function DoneTodos({ isOpen, onToggle, done, renderRow }: DoneTodosProps) {
  const { todos, hasMore, isLoading, hasFailed, showMore, reload } = done

  return (
    <>
      <button type="button" className={styles.toggle} aria-expanded={isOpen} onClick={onToggle}>
        Done{todos.length > 0 ? ` ${todos.length}${hasMore ? '+' : ''}` : ''}
        <ChevronDownIcon size={18} className={styles.chevron} />
      </button>
      {isOpen ? (
        <>
          {hasFailed ? (
            <div className={styles.error} role="alert">
              <span>Couldn&apos;t load your done to-dos.</span>
              <button type="button" className="ui-btn" onClick={reload}>
                Retry
              </button>
            </div>
          ) : null}
          {todos.length === 0 && !hasFailed ? (
            <p className={styles.note} role="status">
              {isLoading ? 'Loading done to-dos…' : 'Nothing done yet.'}
            </p>
          ) : null}
          {todos.length > 0 ? <ul className={styles.list}>{todos.map(renderRow)}</ul> : null}
          {hasMore ? (
            <button type="button" className={`ui-btn ${styles.more}`} onClick={showMore} disabled={isLoading}>
              Show more
            </button>
          ) : null}
        </>
      ) : null}
    </>
  )
}

export default DoneTodos
