import type { InputHTMLAttributes } from 'react'
import styles from './Switch.module.css'

/** An on/off switch: a native checkbox with `role="switch"`. Name it with a `<label>`. */
function Switch(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'className'>) {
  return <input {...props} type="checkbox" role="switch" className={styles.switch} />
}

export default Switch
