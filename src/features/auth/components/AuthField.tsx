import { useId, useState, type InputHTMLAttributes } from 'react'
import { EyeIcon, EyeOffIcon } from '../../../components/icons/index.ts'
import styles from './AuthField.module.css'

type AuthFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> & { label: string }

/** A named field; a password one gets a button that shows what was typed. */
function AuthField({ label, type, ...inputProps }: AuthFieldProps) {
  const id = useId()
  const [isShown, setIsShown] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.control}>
        <input
          {...inputProps}
          id={id}
          className={styles.input}
          type={isPassword && isShown ? 'text' : type}
          // A shown password must not reach a cloud spell checker.
          spellCheck={isPassword ? false : undefined}
          autoCapitalize={isPassword ? 'none' : undefined}
          data-has-toggle={isPassword || undefined}
        />
        {isPassword && (
          <button type="button" className={styles.toggle} aria-label={isShown ? 'Hide password' : 'Show password'} onClick={() => setIsShown(!isShown)}>
            {isShown ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </div>
    </div>
  )
}

export default AuthField
