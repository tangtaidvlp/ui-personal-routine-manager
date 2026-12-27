import type { Todo, TodoPriority } from '../types/todo.ts'

/** The open views of FR-007. All dates are `yyyy-MM-dd` strings, which compare as text. */
export type TodoView = 'ALL' | 'TODAY' | 'UPCOMING' | 'OVERDUE'
export type TodoSort = 'due' | 'priority' | 'created' | 'title'

export const OPEN_VIEWS: { id: TodoView; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'TODAY', label: 'Today' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'OVERDUE', label: 'Overdue' },
]

export const formatDay = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

/** A block on a past day is history: the to-do counts as unscheduled. */
export const isScheduled = (todo: Todo, today: string) => todo.scheduled !== null && todo.scheduled.date >= today

export const isOverdue = (todo: Todo, today: string) => !todo.done && todo.dueDate !== null && todo.dueDate < today

const IN_VIEW: Record<TodoView, (todo: Todo, today: string) => boolean> = {
  ALL: () => true,
  TODAY: (todo, today) => (todo.dueDate !== null && todo.dueDate <= today) || todo.scheduled?.date === today,
  UPCOMING: (todo, today) => (todo.dueDate !== null && todo.dueDate > today) || (todo.scheduled !== null && todo.scheduled.date > today),
  OVERDUE: isOverdue,
}

export const todosInView = (todos: Todo[], view: TodoView, today: string) =>
  todos.filter((todo) => !todo.done && IN_VIEW[view](todo, today))

/** Title and notes, ignoring case. */
export function searchTodos(todos: Todo[], query: string): Todo[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return todos
  return todos.filter((todo) => todo.title.toLowerCase().includes(needle) || todo.notes?.toLowerCase().includes(needle))
}

/** Empty `categoryId` = every category. */
export const filterByCategory = (todos: Todo[], categoryId: string) =>
  categoryId ? todos.filter((todo) => todo.categoryId === categoryId) : todos

const PRIORITY_RANK: Record<TodoPriority, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 }
const priorityRank = (todo: Todo) => (todo.priority ? PRIORITY_RANK[todo.priority] : 3)

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

const newestFirst = (a: Todo, b: Todo) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)

const COMPARE: Record<TodoSort, (a: Todo, b: Todo) => number> = {
  // Undated last: a plain comparison puts '~' after every digit (localeCompare would not).
  due: (a, b) => compareText(a.dueDate ?? '~', b.dueDate ?? '~'),
  priority: (a, b) => priorityRank(a) - priorityRank(b),
  created: newestFirst,
  title: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }),
}

/** Ties: newest first, then id. */
export const sortTodos = (todos: Todo[], sort: TodoSort) =>
  [...todos].sort((a, b) => COMPARE[sort](a, b) || newestFirst(a, b) || a.id.localeCompare(b.id))
