import type { BoardTask } from '../../board/types/board.ts'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'

const DAY_MINUTES = 1440

export type CategoryShare = {
  /** null = Uncategorised. */
  categoryId: string | null
  name: string
  /** Palette id; null = neutral. */
  color: string | null
  minutes: number
  /** Of `scaleMinutes`. */
  percent: number
}

export type DayCategoryOverview = {
  shares: CategoryShare[]
  plannedMinutes: number
  freeMinutes: number
  scaleMinutes: number
}

/** Planned minutes per category; an unknown or missing category counts as Uncategorised (F027). */
export function dayCategoryShare(tasks: BoardTask[], categories: TaskCategory[] = []): DayCategoryOverview {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const minutesBy = new Map<string | null, number>()
  let plannedMinutes = 0
  for (const task of tasks) {
    const id = task.categoryId && byId.has(task.categoryId) ? task.categoryId : null
    minutesBy.set(id, (minutesBy.get(id) ?? 0) + task.durationMinutes)
    plannedMinutes += task.durationMinutes
  }
  const scaleMinutes = Math.max(DAY_MINUTES, plannedMinutes)
  const shares = [...minutesBy]
    .filter(([, minutes]) => minutes > 0)
    .map(([id, minutes]): CategoryShare => {
      const category = id ? byId.get(id) : undefined
      return {
        categoryId: id,
        name: category?.name ?? 'Uncategorised',
        color: category?.color ?? null,
        minutes,
        percent: (minutes / scaleMinutes) * 100,
      }
    })
    .sort((a, b) => Number(a.categoryId === null) - Number(b.categoryId === null) || b.minutes - a.minutes)
  return { shares, plannedMinutes, freeMinutes: Math.max(0, DAY_MINUTES - plannedMinutes), scaleMinutes }
}
