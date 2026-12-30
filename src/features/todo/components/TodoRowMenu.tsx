import MenuButton from '../../../components/MenuButton.tsx'
import { MoreIcon } from '../../../components/icons/index.ts'
import type { Todo } from '../types/todo.ts'
import TodoActions, { type TodoActionHandlers } from './TodoActions.tsx'
import styles from './TodoRowMenu.module.css'

type TodoRowMenuProps = TodoActionHandlers & {
  todo: Todo
  /** Phones open a card, which the page shows (a row may move while it is open). */
  isMobile: boolean
  onOpenCard: (todo: Todo) => void
}

/** A row's "…": a small menu on wide screens, the options card on phones. */
function TodoRowMenu({ todo, isMobile, onOpenCard, ...handlers }: TodoRowMenuProps) {
  const label = `Options: ${todo.title}`

  if (isMobile) {
    return (
      <button type="button" className={styles.more} aria-label={label} aria-haspopup="dialog" onClick={() => onOpenCard(todo)}>
        <MoreIcon size={20} />
      </button>
    )
  }
  return (
    <MenuButton label={label} content={<MoreIcon size={20} />} className={styles.more} align="end" panelWidth="wide">
      <TodoActions todo={todo} {...handlers} />
    </MenuButton>
  )
}

export default TodoRowMenu
