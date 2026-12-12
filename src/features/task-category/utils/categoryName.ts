import type { TaskCategory } from '../types/taskCategory.ts'

/** The name of a task's category, or null when it has none (or the list hasn't loaded). */
export function categoryName(categories: TaskCategory[] | undefined, categoryId: string | null | undefined): string | null {
  if (!categoryId) return null
  return categories?.find((category) => category.id === categoryId)?.name ?? null
}
