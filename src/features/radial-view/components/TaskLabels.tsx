import type { CSSProperties } from 'react'
import { formatDuration } from '../../../utils/formatDuration.ts'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import { categoryName } from '../../task-category/utils/categoryName.ts'
import { formatTime } from '../../board/utils/dragSession.ts'
import type { LabelSide } from '../utils/radialLabels.ts'
import type { RadialTask } from './RadialDayChart.tsx'
import styles from './TaskLabels.module.css'

export type LabelBox = { side: LabelSide; left: number; top: number; width: number; height: number }

type LabelledTask<T> = {
  id: string
  task: T
  start: number
  duration: number
  /** Where the label sits beside the clock and its leader line; absent = listed under the clock. */
  box?: LabelBox
  leader?: string
}

type LeaderLinesProps<T> = { items: LabelledTask<T>[]; currentId?: string }

/** SVG lines from each arc to its label, in the task's colour. */
export function LeaderLines<T extends RadialTask>({ items, currentId }: LeaderLinesProps<T>) {
  const { palette } = usePalette()
  return items.map((item) =>
    item.leader ? (
      <polyline
        key={item.id}
        className={styles.leader}
        points={item.leader}
        style={resolveTaskColor(item.task.color, palette) as CSSProperties}
        data-current={currentId === item.id ? '' : undefined}
      />
    ) : null,
  )
}

type TaskLabelsProps<T> = {
  items: LabelledTask<T>[]
  /** Beside the clock (items carry a `box`), or a scrolling list under it. */
  placement: 'ring' | 'list'
  categories?: TaskCategory[]
  currentId?: string
  showCompletion: boolean
  /** Absent = view-only: labels are plain text. */
  onTaskClick?: (task: T) => void
}

/** Name, times, length and category of each task; the current one is solid in its own colour. */
function TaskLabels<T extends RadialTask>({ items, placement, categories, currentId, showCompletion, onTaskClick }: TaskLabelsProps<T>) {
  const { palette } = usePalette()
  return (
    <ul className={styles[placement]}>
      {items.map(({ id, task, start, duration, box }) => {
        const done = showCompletion && Boolean(task.completed)
        const isNow = currentId === id
        const from = formatTime(start)
        const end = formatTime(start + duration)
        const length = formatDuration(duration)
        const category = categoryName(categories, task.categoryId)
        // The name follows what is shown, so "Done" sits beside the task's name (WCAG 2.5.3).
        const speech = [task.name, done && !isNow && 'done', `${from} to ${end}`, length, category, isNow && 'now'].filter(Boolean).join(', ')
        const content = (
          <>
            <span className={styles.nameLine}>
              <span className={styles.name}>{task.name}</span>
              {/* The current task shows by its colour fill, so only Done gets a pill (screen readers still hear "now"). */}
              {' '}
              {done && !isNow ? <span className={styles.done}>Done</span> : null}
            </span>{' '}
            <span className={styles.time}>{[`${from} to ${end}`, length, category].filter(Boolean).join(' · ')}</span>
          </>
        )
        return (
          <li
            key={id}
            className={styles.item}
            style={{
              ...(resolveTaskColor(task.color, palette) as CSSProperties),
              ...(box && { left: box.left, top: box.top, width: box.width, height: box.height }),
            }}
            data-side={box?.side}
            data-current={isNow ? '' : undefined}
          >
            {onTaskClick ? (
              <button type="button" className={styles.row} aria-label={speech} title={task.name} onClick={() => onTaskClick(task)}>
                {content}
              </button>
            ) : (
              <span className={styles.row} title={task.name}>
                {content}
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export default TaskLabels
