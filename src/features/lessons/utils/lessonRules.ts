/**
 * What a valid lesson is. Mirror of the backend `funcs/LessonRules.java`:
 * same limit and messages, length counted after trimming.
 */
export const LESSON_TEXT_MAX = 1000
/** Used only when the server omits the limit. */
export const DEFAULT_LESSON_LIMIT = 100

export const LESSON_REQUIRED = 'Lesson is required.'
export const LESSON_TOO_LONG = `Lesson must be ${LESSON_TEXT_MAX} characters or fewer.`
export const lessonLimitMessage = (limit: number) => `You can have up to ${limit} lessons.`

export type LessonValidation = { ok: true; text: string } | { ok: false; message: string }

export function validateLessonText(text: string | null | undefined): LessonValidation {
  const trimmed = (text ?? '').trim()
  if (trimmed === '') return { ok: false, message: LESSON_REQUIRED }
  if (trimmed.length > LESSON_TEXT_MAX) return { ok: false, message: LESSON_TOO_LONG }
  return { ok: true, text: trimmed }
}
