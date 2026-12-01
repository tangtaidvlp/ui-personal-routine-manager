import { apiRequest } from '../../../lib/api.ts'
import type { DailyRoutine, DailyTask } from '../types/dailyRoutine.ts'
import type { TaskChanges } from '../../undo/types/undo.ts'

export async function fetchDailyRoutine(userId: string, date: string): Promise<DailyRoutine> {
  return apiRequest<DailyRoutine>(`/api/routine-manager/daily-routine/${userId}?date=${date}`,
    { method: 'GET' },
  )
}

export async function ensureDailyRoutine(userId: string, date: string): Promise<DailyRoutine> {
  return apiRequest<DailyRoutine>(
    `/api/routine-manager/daily-routine/${userId}?date=${date}`,
    { method: 'POST' },
  )
}

/** Reset day (specs/F012): replace the day's tasks with a fresh copy of its default routine. Past days → 400. */
export async function resetDailyRoutine(userId: string, date: string): Promise<void> {
  await apiRequest<void>(
    `/api/routine-manager/daily-routine/${userId}/${date}/reset`,
    { method: 'POST' },
  )
}

export async function createDailyTasks(routineId: string, tasks: DailyTask[]): Promise<DailyTask[]> {
  return apiRequest<DailyTask[]>(
    `/api/routine-manager/daily-routine/${routineId}/tasks`,
    { method: 'POST', json: tasks },
  )
}

export async function updateDailyTasks(tasks: DailyTask[]): Promise<DailyTask[]> {
  return apiRequest<DailyTask[]>(
    '/api/routine-manager/daily-routine/tasks',
    { method: 'PUT', json: tasks },
  )
}

export async function deleteDailyTasks(taskIds: string[]): Promise<void> {
  await apiRequest<void>(
    `/api/routine-manager/daily-routine/tasks?taskIds=${taskIds.join(',')}`,
    { method: 'DELETE' },
  )
}

/** Applies one undo/redo step atomically (F018). Returns the ids of the created tasks, in request order. */
export async function applyDailyTaskChanges(userId: string, date: string, changes: TaskChanges): Promise<string[]> {
  const result = await apiRequest<{ createdIds: string[] }>(
    `/api/routine-manager/daily-routine/${userId}/${date}/task-changes`,
    { method: 'POST', json: changes },
  )
  return result.createdIds
}
