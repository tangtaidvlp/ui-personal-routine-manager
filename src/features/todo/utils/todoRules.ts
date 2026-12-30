import type { Todo, TodoRequest } from '../types/todo.ts'

/** What a valid to-do is. Mirror of the backend rules: same limits and messages (contracts/todos-api.md). */
export const TITLE_MAX = 255
export const NOTES_MAX = 1000
export const DURATION_MAX_MINUTES = 1440
export const STEPS_MAX = 50
export const STEP_TEXT_MAX = 255
/** Used only when the server omits the limit. */
export const DEFAULT_TODO_LIMIT = 500

export const TITLE_REQUIRED = 'Title is required.'
export const TITLE_TOO_LONG = `Title must be ${TITLE_MAX} characters or fewer.`
export const NOTES_TOO_LONG = `Notes must be ${NOTES_MAX} characters or fewer.`
export const DURATION_OUT_OF_RANGE = 'Duration must be between 1 minute and 24 hours.'
export const PRIORITY_INVALID = 'Priority must be HIGH, MEDIUM or LOW.'
export const TOO_MANY_STEPS = `A to-do can have up to ${STEPS_MAX} steps.`
export const STEP_REQUIRED = 'Step text is required.'
export const STEP_TOO_LONG = `Step text must be ${STEP_TEXT_MAX} characters or fewer.`
export const todoLimitMessage = (limit: number) => `You can have up to ${limit} open to-dos.`
export const ENDS_AFTER_MIDNIGHT = 'The task must end by 24:00.'
export const PAST_DAY = "Past days can't be scheduled."
export const DAY_NOT_PLANNED = 'Plan this day first.'
export const REOPEN_BEFORE_SCHEDULING = 'Reopen the to-do before scheduling it.'

export type TodoValidation = { ok: true; value: TodoRequest } | { ok: false; message: string }

/** A to-do with only a title; every other field empty. */
export const emptyTodoRequest = (title: string): TodoRequest => ({
  title,
  notes: null,
  dueDate: null,
  priority: null,
  durationMinutes: null,
  categoryId: null,
  steps: [],
})

/** What a PUT sends to keep a saved to-do as it is (it replaces every field). */
export const toTodoRequest = ({ title, notes, dueDate, priority, durationMinutes, categoryId, steps }: Todo): TodoRequest => ({
  title,
  notes,
  dueDate,
  priority,
  durationMinutes,
  categoryId,
  steps,
})

/** Trims the texts and returns the first broken rule, if any. */
export function validateTodo(request: TodoRequest): TodoValidation {
  const title = request.title.trim()
  const notes = request.notes?.trim() || null
  const steps = request.steps.map((step) => ({ ...step, text: step.text.trim() }))
  const { durationMinutes } = request
  const fail = (message: string): TodoValidation => ({ ok: false, message })

  if (!title) return fail(TITLE_REQUIRED)
  if (title.length > TITLE_MAX) return fail(TITLE_TOO_LONG)
  if (notes && notes.length > NOTES_MAX) return fail(NOTES_TOO_LONG)
  if (durationMinutes !== null && !(Number.isInteger(durationMinutes) && durationMinutes >= 1 && durationMinutes <= DURATION_MAX_MINUTES)) {
    return fail(DURATION_OUT_OF_RANGE)
  }
  if (steps.length > STEPS_MAX) return fail(TOO_MANY_STEPS)
  if (steps.some((step) => !step.text)) return fail(STEP_REQUIRED)
  if (steps.some((step) => step.text.length > STEP_TEXT_MAX)) return fail(STEP_TOO_LONG)
  return { ok: true, value: { ...request, title, notes, steps } }
}
