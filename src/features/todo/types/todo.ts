/** To-dos (specs/F030-todo-list, contracts/todos-api.md). */

export type TodoPriority = 'HIGH' | 'MEDIUM' | 'LOW'

export type TodoStep = { text: string; done: boolean }

/** The linked timeline block, also when its day has passed. */
export type TodoSchedule = { taskId: string; date: string; startTime: string; durationMinutes: number }

/** What POST and PUT send; PUT replaces every field and all steps. */
export type TodoRequest = {
  title: string
  notes: string | null
  /** `yyyy-MM-dd`. */
  dueDate: string | null
  priority: TodoPriority | null
  durationMinutes: number | null
  categoryId: string | null
  steps: TodoStep[]
}

export type Todo = TodoRequest & {
  id: string
  done: boolean
  completedAt: string | null
  createdAt: string
  scheduled: TodoSchedule | null
}

export type OpenTodos = {
  /** Newest first. */
  todos: Todo[]
  /** How many open to-dos a user may have (app setting). */
  limit: number
}

/** `total` counts every done to-do, not only this page's. */
export type DoneTodosPage = { todos: Todo[]; hasMore: boolean; total: number }
