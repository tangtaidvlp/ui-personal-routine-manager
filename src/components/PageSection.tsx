import { useId, type ReactNode } from 'react'
import styles from './PageSection.module.css'

type PageSectionProps = {
  title: ReactNode
  note?: string
  /** Sits at the right of the heading. */
  action?: ReactNode
  children: ReactNode
}

/** A titled part of a page, named after its heading. */
function PageSection({ title, note, action, children }: PageSectionProps) {
  const titleId = useId()
  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className={styles.head}>
        <div className={styles.titleRow}>
          <h2 id={titleId}>{title}</h2>
          {action}
        </div>
        {note ? <p>{note}</p> : null}
      </div>
      {children}
    </section>
  )
}

export default PageSection
