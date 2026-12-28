import { describe, expect, it } from 'vitest'
import { emptyTodoRequest, validateTodo } from './todoRules.ts'
import type { TodoRequest } from '../types/todo.ts'

const check = (patch: Partial<TodoRequest>) => validateTodo({ ...emptyTodoRequest('Milk'), ...patch })
const message = (patch: Partial<TodoRequest>) => {
  const result = check(patch)
  return result.ok ? null : result.message
}

describe('validateTodo', () => {
  it('trims title, notes and step text; blank notes become null', () => {
    expect(check({ title: '  Milk ', notes: '   ', steps: [{ text: ' go ', done: true }] })).toEqual({
      ok: true,
      value: { ...emptyTodoRequest('Milk'), steps: [{ text: 'go', done: true }] },
    })
  })

  it('refuses a blank or too long title and too long notes', () => {
    expect(message({ title: '  ' })).toBe('Title is required.')
    expect(message({ title: 'a'.repeat(256) })).toBe('Title must be 255 characters or fewer.')
    expect(message({ title: 'a'.repeat(255) })).toBeNull()
    expect(message({ notes: 'a'.repeat(1001) })).toBe('Notes must be 1000 characters or fewer.')
  })

  it('accepts 1 to 1440 whole minutes or none', () => {
    for (const durationMinutes of [null, 1, 1440]) expect(message({ durationMinutes })).toBeNull()
    for (const durationMinutes of [0, -5, 1441, 1.5, Number.NaN]) {
      expect(message({ durationMinutes })).toBe('Duration must be between 1 minute and 24 hours.')
    }
  })

  it('limits the steps and their text', () => {
    const step = { text: 'go', done: false }
    expect(message({ steps: Array(51).fill(step) })).toBe('A to-do can have up to 50 steps.')
    expect(message({ steps: [{ text: ' ', done: false }] })).toBe('Step text is required.')
    expect(message({ steps: [{ text: 'a'.repeat(256), done: false }] })).toBe('Step text must be 255 characters or fewer.')
  })
})
