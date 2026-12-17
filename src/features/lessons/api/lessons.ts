import { apiRequest } from '../../../lib/api.ts'
import type { Lesson, LessonList } from '../types/lesson.ts'
import { DEFAULT_LESSON_LIMIT } from '../utils/lessonRules.ts'

/** Self lessons API (specs/F029-self-lessons contracts/lessons-api.md). */

const lessonsPath = (userId: string) => `/api/v1/users/${encodeURIComponent(userId)}/lessons`
const lessonPath = (userId: string, lessonId: string) => `${lessonsPath(userId)}/${encodeURIComponent(lessonId)}`

function toLesson(raw: unknown): Lesson {
  const value = (raw ?? {}) as Record<string, unknown>
  return {
    id: String(value.id ?? ''),
    text: typeof value.text === 'string' ? value.text : '',
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : '',
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : '',
  }
}

export async function fetchLessons(userId: string): Promise<LessonList> {
  const raw = await apiRequest<{ lessons?: unknown; limit?: unknown } | null>(lessonsPath(userId), { method: 'GET' })
  const lessons = Array.isArray(raw?.lessons) ? raw.lessons.map(toLesson) : []
  const limit = typeof raw?.limit === 'number' ? raw.limit : DEFAULT_LESSON_LIMIT
  return { lessons, limit }
}

export async function createLesson(userId: string, text: string): Promise<Lesson> {
  return toLesson(await apiRequest(lessonsPath(userId), { method: 'POST', json: { text } }))
}

export async function updateLesson(userId: string, lessonId: string, text: string): Promise<Lesson> {
  return toLesson(await apiRequest(lessonPath(userId, lessonId), { method: 'PUT', json: { text } }))
}

export async function deleteLesson(userId: string, lessonId: string): Promise<void> {
  await apiRequest(lessonPath(userId, lessonId), { method: 'DELETE' })
}
