import type { CSSProperties } from 'react'
import type { Column } from '../utils/analyticsStory.ts'
import styles from './DayColumns.module.css'

type DayColumnsProps = {
  columns: Column[]
  /** Colour of each part of a bar. */
  partProps: (id: string | null) => { className: string; style?: CSSProperties }
}

/** One bar per day. Each bar is one image whose name says its figures. */
function DayColumns({ columns, partProps }: DayColumnsProps) {
  const largest = Math.max(1, ...columns.map((column) => column.size))
  // A month of bars is too narrow for figures below; they show on hover.
  const isMonth = columns.length > 7
  return (
    <div className={styles.columns} data-month={isMonth}>
      {columns.map((column) => (
        <div
          key={column.key}
          className={styles.column}
          role="img"
          aria-label={column.summary}
          title={isMonth ? column.summary : undefined}
          data-empty={column.size === 0}
        >
          <div className={styles.plot}>
            <div className={styles.bar} style={column.size ? { height: `${(100 * column.size) / largest}%` } : undefined}>
              {column.parts.map((part) => {
                const { className, style } = partProps(part.id)
                return <span key={part.id ?? 'none'} className={className} style={{ ...style, height: `${(100 * part.amount) / column.size}%` }} />
              })}
            </div>
          </div>
          {isMonth ? null : <div className={styles.text}>{column.text}</div>}
          <div className={styles.label}>{column.label}</div>
        </div>
      ))}
    </div>
  )
}

export default DayColumns
