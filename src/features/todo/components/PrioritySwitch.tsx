import { useEffect, useRef } from 'react'
import { PRIORITIES } from '../utils/priority.ts'
import type { TodoPriority } from '../types/todo.ts'
import styles from './PrioritySwitch.module.css'

type PrioritySwitchProps = {
  value: TodoPriority | null
  /** Pressing the picked one clears it. */
  onChange: (priority: TodoPriority | null) => void
}

/** "Priority": High, Medium or Low; the picked part takes the priority's colour (rules §5). */
function PrioritySwitch({ value, onChange }: PrioritySwitchProps) {
  const pressedRef = useRef<HTMLButtonElement | null>(null)

  // A new priority can move the to-do in its list, which drops the focus: give it back.
  useEffect(() => {
    if (document.activeElement === document.body) pressedRef.current?.focus()
    pressedRef.current = null
  }, [value])

  return (
    <div className={styles.field}>
      <span aria-hidden="true">Priority</span>
      <div className={`ui-segmented ${styles.switch}`} role="group" aria-label="Priority">
        {PRIORITIES.map((priority) => (
          <button
            key={priority.value}
            type="button"
            className={`ui-segmented-btn ${styles.pick}`}
            data-priority={priority.value}
            aria-pressed={value === priority.value}
            onClick={(event) => {
              pressedRef.current = event.currentTarget
              onChange(value === priority.value ? null : priority.value)
            }}
          >
            {priority.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default PrioritySwitch
