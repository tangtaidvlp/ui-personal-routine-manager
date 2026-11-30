import { apiRequest } from '../../../lib/api.ts'
import { currentLocalTime } from '../../../lib/localTime.ts'
import type { ReflectionTask, ReflectionView } from '../types/reflection.ts'

/** F007: every reflection endpoint returns the full ReflectionView. */
function base(userId: string, date: string): string {
  return `/api/routine-manager/daily-reflection/${userId}/${date}`
}

/** Read only: never creates a reflection. */
export function fetchReflection(userId: string, date: string): Promise<ReflectionView> {
  return apiRequest<ReflectionView>(base(userId, date), { method: 'GET' })
}

/** Create-or-get: copies the day's plan the first time. */
export function ensureReflection(userId: string, date: string): Promise<ReflectionView> {
  return apiRequest<ReflectionView>(base(userId, date), { method: 'POST' })
}

type TaskWrite = Pick<ReflectionTask, 'name' | 'description' | 'startTime' | 'durationMinutes' | 'color'> & { id?: string }

function toWrite(task: ReflectionTask): TaskWrite {
  return {
    id: task.id,
    name: task.name,
    description: task.description ?? null,
    startTime: task.startTime,
    durationMinutes: task.durationMinutes,
    color: task.color ?? null,
  }
}

export function createReflectionTasks(userId: string, date: string, tasks: ReflectionTask[]): Promise<ReflectionView> {
  return apiRequest<ReflectionView>(`${base(userId, date)}/tasks`, {
    method: 'POST',
    json: tasks.map(({ id: _id, ...task }) => toWrite(task)),
  })
}

export function updateReflectionTasks(userId: string, date: string, tasks: ReflectionTask[]): Promise<ReflectionView> {
  return apiRequest<ReflectionView>(`${base(userId, date)}/tasks`, { method: 'PUT', json: tasks.map(toWrite) })
}

export function deleteReflectionTasks(userId: string, date: string, taskIds: string[]): Promise<ReflectionView> {
  return apiRequest<ReflectionView>(`${base(userId, date)}/tasks?taskIds=${taskIds.join(',')}`, { method: 'DELETE' })
}

/** Buddy's encouraging note; ApiError 503 when Buddy is unavailable. */
export function requestReflectionFeedback(userId: string, date: string): Promise<ReflectionView> {
  return apiRequest<ReflectionView>(`${base(userId, date)}/feedback?localTime=${encodeURIComponent(currentLocalTime())}`, {
    method: 'POST',
  })
}
