import { apiRequest } from '../../../lib/api.ts'
import type { RoutineType } from '../../../types/routineType.ts'
import type { TaskChanges } from '../../undo/types/undo.ts'
import type { RoutineTask } from '../types/routine.ts'

export async function createDefaultTasks(routineId: string, tasks: RoutineTask[]): Promise<RoutineTask[]> {
  return apiRequest<RoutineTask[]>(`/api/v1/default-routine/${routineId}/tasks`, {
    method: 'POST',
    json: tasks,
  })
}

export async function updateDefaultTasks(tasks: RoutineTask[]): Promise<RoutineTask[]> {
  return apiRequest<RoutineTask[]>('/api/v1/default-routine/tasks', {
    method: 'PUT',
    json: tasks,
  })
}

export async function deleteDefaultTasks(taskIds: string[]): Promise<void> {
  await apiRequest<void>(`/api/v1/default-routine/tasks?taskIds=${taskIds.join(',')}`, {
    method: 'DELETE',
  })
}

/** Applies one undo/redo step atomically (F018). Returns the ids of the created tasks, in request order. */
export async function applyDefaultTaskChanges(userId: string, type: RoutineType, changes: TaskChanges): Promise<string[]> {
  const result = await apiRequest<{ createdIds: string[] }>(`/api/v1/default-routine/users/${userId}/task-changes?type=${type}`, {
    method: 'POST',
    json: changes,
  })
  return result.createdIds
}
