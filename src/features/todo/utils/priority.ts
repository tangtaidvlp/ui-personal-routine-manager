import type { TodoPriority } from '../types/todo.ts'

export const PRIORITIES: { value: TodoPriority; label: string }[] = [
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
]

export const priorityLabel = (priority: TodoPriority) => PRIORITIES.find(({ value }) => value === priority)?.label ?? priority

/** The add field's flag steps through none, High, Medium, Low. */
export const nextPriority = (priority: TodoPriority | null): TodoPriority | null =>
  PRIORITIES[PRIORITIES.findIndex(({ value }) => value === priority) + 1]?.value ?? null
