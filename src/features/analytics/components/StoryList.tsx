import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { StoryRow } from '../utils/analyticsStory.ts'
import styles from './StoryList.module.css'

const SHOWN_AT_FIRST = 3

/** Rows of praise or of things worth noting; more than three are folded away. */
function StoryList({ rows, tone }: { rows: StoryRow[]; tone: 'praise' | 'note' }) {
  const [showsAll, setShowsAll] = useState(false)
  const hiddenCount = rows.length - SHOWN_AT_FIRST
  return (
    <>
      <ul className={styles.list} data-tone={tone}>
        {(showsAll ? rows : rows.slice(0, SHOWN_AT_FIRST)).map((row, index) => (
          <li key={index} className={styles.row}>
            <div className={styles.text}>
              <div>{row.title}</div>
              <div className={styles.detail}>{row.detail}</div>
            </div>
            {row.canPlanToday ? (
              <Link to="/today" className={`ui-btn ${styles.action}`}>
                Plan today
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
      {hiddenCount > 0 ? (
        <button type="button" className={`ui-btn ui-btn-ghost ${styles.more}`} aria-expanded={showsAll} onClick={() => setShowsAll(!showsAll)}>
          {showsAll ? 'Show less' : `Show ${hiddenCount} more`}
        </button>
      ) : null}
    </>
  )
}

export default StoryList
