import { ApiError, apiRequest } from '../../../lib/api.ts'
import { currentLocalTime } from '../../../lib/localTime.ts'
import type { DailyRoutine, DailyTask } from '../types/dailyRoutine.ts'
import type { TaskChanges } from '../../undo/types/undo.ts'
import { assertChatHistoryPage, type ChatHistoryPage } from '../../buddy-chat/types/chatHistory.ts'
import type { BuddyReply } from '../../buddy-chat/types/buddyReply.ts'
import { parseBuddyReply } from '../../buddy-chat/utils/buddyReply.ts'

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

export async function submitDailyRoutineChat(
  userId: string,
  dailyRoutine: DailyRoutine,
  date: string,
  message: string,
): Promise<BuddyReply> {
  const data = await apiRequest<unknown>(`/api/ai/chat/daily-routine/${userId}`, {
    method: 'POST',
    json: { dailyRoutine, date, message, localTime: currentLocalTime() },
  })

  return parseBuddyReply(data)
}

/** One page of the stored Buddy conversation for a day (F004). Omit `before` for the newest page. */
export async function fetchDailyRoutineChatHistory(
  userId: string,
  date: string,
  before?: number | null,
): Promise<ChatHistoryPage> {
  const query = before != null ? `?before=${before}` : ''
  const data = await apiRequest<unknown>(`/api/ai/chat/daily-routine/${userId}/${date}/messages${query}`, {
    method: 'GET',
  })
  try {
    assertChatHistoryPage(data)
  } catch {
    throw new ApiError(502, 'Invalid chat history payload')
  }
  return data
}

/** Applies one undo/redo step atomically (F018). Returns the ids of the created tasks, in request order. */
export async function applyDailyTaskChanges(userId: string, date: string, changes: TaskChanges): Promise<string[]> {
  const result = await apiRequest<{ createdIds: string[] }>(
    `/api/routine-manager/daily-routine/${userId}/${date}/task-changes`,
    { method: 'POST', json: changes },
  )
  return result.createdIds
}
