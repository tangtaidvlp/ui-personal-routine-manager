import { apiRequest } from '../../../lib/api.ts'
import type { TaskCategory, TaskCategoryInput } from '../types/taskCategory.ts'

/** Task categories API (specs/F026 contracts/categories-api.md). */

const basePath = (userId: string) => `/api/v1/users/${encodeURIComponent(userId)}/task-categories`
const itemPath = (userId: string, id: string) => `${basePath(userId)}/${encodeURIComponent(id)}`

export async function fetchTaskCategories(userId: string): Promise<TaskCategory[]> {
  return (await apiRequest<TaskCategory[] | null>(basePath(userId), { method: 'GET' })) ?? []
}

export async function createTaskCategory(userId: string, input: TaskCategoryInput): Promise<TaskCategory> {
  return apiRequest<TaskCategory>(basePath(userId), { method: 'POST', json: input })
}

export async function updateTaskCategory(userId: string, id: string, input: TaskCategoryInput): Promise<TaskCategory> {
  return apiRequest<TaskCategory>(itemPath(userId, id), { method: 'PUT', json: input })
}

export async function deleteTaskCategory(userId: string, id: string): Promise<void> {
  await apiRequest(itemPath(userId, id), { method: 'DELETE' })
}
