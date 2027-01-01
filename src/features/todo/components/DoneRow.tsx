import type { ReactNode } from 'react'
import { CheckIcon } from '../../../components/icons/index.ts'
import type { Todo } from '../types/todo.ts'
import styles from './DoneRow.module.css'

type DoneRowProps = {
  todo: Todo
  /** At the end of the row. */
  children?: ReactNode
}

/** A finished to-do: a tick and its crossed-out title, only to look at. */
function DoneRow({ todo, children }: DoneRowProps) {
  return (
    <li className={styles.row}>
      <span className={styles.tick} aria-hidden="true">
        <CheckIcon size={12} strokeWidth={3.2} />
      </span>
      <span className={styles.title}>{todo.title}</span>
      {children}
    </li>
  )
}

export default DoneRow
