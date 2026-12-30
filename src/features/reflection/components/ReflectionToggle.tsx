import { FUTURE_REFLECTION_HINT } from '../utils/reflectionAvailability.ts'
import styles from './ReflectionToggle.module.css'

type Props = {
  on: boolean
  disabled?: boolean
  onToggle: () => void
}

/** F007 FR-001: the compact on/off "Reflection" button that lives in the board toolbar. */
function ReflectionToggle({ on, disabled = false, onToggle }: Props) {
  return (
    <button
      type="button"
      className={on ? `ui-btn ${styles.toggle} is-active` : `ui-btn ${styles.toggle}`}
      aria-pressed={on}
      disabled={disabled}
      onClick={onToggle}
      title={disabled ? FUTURE_REFLECTION_HINT : on ? 'Back to your plan' : 'Record what really happened'}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.label}>Reflection</span>
    </button>
  )
}

export default ReflectionToggle
