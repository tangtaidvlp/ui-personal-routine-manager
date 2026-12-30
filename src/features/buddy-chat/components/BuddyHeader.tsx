import type { ReactNode } from 'react'
import { BuddyFace } from '../../../components/icons/index.ts'
import { isBuddyAsleep } from '../utils/isBuddyAsleep.ts'
import styles from './BuddyHeader.module.css'

/** Who you are chatting with: Buddy's face and name, with the caller's control at the right. */
function BuddyHeader({ children }: { children?: ReactNode }) {
  return (
    <div className={styles.header}>
      <span className={styles.avatar}>
        <BuddyFace size={44} isAsleep={isBuddyAsleep()} />
        <span className={styles.dot} aria-hidden="true" />
      </span>
      <div className={styles.text}>
        <h2 className={styles.name}>Buddy</h2>
        <p className={styles.presence}>Active now</p>
      </div>
      {children}
    </div>
  )
}

export default BuddyHeader
