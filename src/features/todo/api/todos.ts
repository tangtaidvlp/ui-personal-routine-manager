import { apiRequest } from '../../../lib/api.ts'
import type { DoneTodosPage, OpenTodos, Todo, TodoPriority, TodoRequest, TodoSchedule, TodoStep } from '../types/todo.ts'
import { DEFAULT_TODO_LIMIT } from '../utils/todoRules.ts'

/** To-do API (specs/F030-todo-list contracts/todos-api.md). */

const todosPath = (userId: string) => `/api/v1/users/${encodeURIComponent(userId)}/todos`
const todoPath = (userId: string, todoId: string) => `${todosPath(userId)}/${encodeURIComponent(todoId)}`

type Raw = Record<string, unknown>

const text = (value: unknown) => (typeof value === 'string' && value ? value : null)

function toStep(raw: unknown): TodoStep {
  const value = (raw ?? {}) as Raw
  return { text: text(value.text) ?? '', done: value.done === true }
}

function toSchedule(raw: unknown): TodoSchedule | null {
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Raw
  return {
    taskId: String(value.taskId ?? ''),
    date: text(value.date) ?? '',
    startTime: (text(value.startTime) ?? '').slice(0, 5),
    durationMinutes: typeof value.durationMinutes === 'number' ? value.durationMinutes : 0,
  }
}

const isPriority = (value: unknown): value is TodoPriority => value === 'HIGH' || value === 'MEDIUM' || value === 'LOW'

function toTodo(raw: unknown): Todo {
  const value = (raw ?? {}) as Raw
  return {
    id: String(value.id ?? ''),
    title: text(value.title) ?? '',
    notes: text(value.notes),
    dueDate: text(value.dueDate),
    priority: isPriority(value.priority) ? value.priority : null,
    durationMinutes: typeof value.durationMinutes === 'number' ? value.durationMinutes : null,
    categoryId: text(value.categoryId),
    steps: Array.isArray(value.steps) ? value.steps.map(toStep) : [],
    done: value.done === true,
    completedAt: text(value.completedAt),
    createdAt: text(value.createdAt) ?? '',
    scheduled: toSchedule(value.scheduled),
  }
}

const toTodos = (raw: unknown) => (Array.isArray(raw) ? raw.map(toTodo) : [])

export async function fetchTodos(userId: string): Promise<OpenTodos> {
  const raw = await apiRequest<{ todos?: unknown; limit?: unknown } | null>(todosPath(userId), { method: 'GET' })
  return { todos: toTodos(raw?.todos), limit: typeof raw?.limit === 'number' ? raw.limit : DEFAULT_TODO_LIMIT }
}

export async function fetchDoneTodos(userId: string, page: number): Promise<DoneTodosPage> {
  const raw = await apiRequest<{ todos?: unknown; hasMore?: unknown; total?: unknown } | null>(`${todosPath(userId)}/done?page=${page}`, { method: 'GET' })
  const todos = toTodos(raw?.todos)
  return { todos, hasMore: raw?.hasMore === true, total: typeof raw?.total === 'number' ? raw.total : todos.length }
}

export async function fetchTodo(userId: string, todoId: string): Promise<Todo> {
  return toTodo(await apiRequest(todoPath(userId, todoId), { method: 'GET' }))
}

export async function createTodo(userId: string, request: TodoRequest): Promise<Todo> {
  return toTodo(await apiRequest(todosPath(userId), { method: 'POST', json: request }))
}

export async function updateTodo(userId: string, todoId: string, request: TodoRequest): Promise<Todo> {
  return toTodo(await apiRequest(todoPath(userId, todoId), { method: 'PUT', json: request }))
}

export async function setTodoDone(userId: string, todoId: string, done: boolean): Promise<Todo> {
  return toTodo(await apiRequest(`${todoPath(userId, todoId)}/done`, { method: 'PUT', json: { done } }))
}

export async function scheduleTodo(userId: string, todoId: string, date: string, startTime: string): Promise<Todo> {
  return toTodo(await apiRequest(`${todoPath(userId, todoId)}/schedule`, { method: 'PUT', json: { date, startTime } }))
}

export async function unscheduleTodo(userId: string, todoId: string): Promise<Todo> {
  return toTodo(await apiRequest(`${todoPath(userId, todoId)}/schedule`, { method: 'DELETE' }))
}

export async function deleteTodo(userId: string, todoId: string): Promise<void> {
  await apiRequest(todoPath(userId, todoId), { method: 'DELETE' })
}
