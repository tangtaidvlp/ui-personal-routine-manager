import { describe, expect, it } from 'vitest'
import { applyFilters, countActiveFilters, DEFAULT_FILTERS, dueText, filterByCategory, isScheduled, searchTodos, sortTodos, todosInView, type TodoView } from './todoViews.ts'
import { emptyTodoRequest } from './todoRules.ts'
import type { Todo } from '../types/todo.ts'

const TODAY = '2026-03-10'
const todo = (id: string, patch: Partial<Todo> = {}): Todo => ({
  ...emptyTodoRequest(id),
  id,
  done: false,
  completedAt: null,
  createdAt: '2026-03-01T00:00:00Z',
  scheduled: null,
  ...patch,
})
const on = (date: string) => ({ taskId: 't', date, startTime: '09:00', durationMinutes: 30 })
const ids = (todos: Todo[]) => todos.map((item) => item.id)

describe('todosInView', () => {
  const list = [
    todo('undated'),
    todo('overdue', { dueDate: '2026-03-09' }),
    todo('dueToday', { dueDate: TODAY }),
    todo('later', { dueDate: '2026-03-11' }),
    todo('slotToday', { scheduled: on(TODAY) }),
    todo('slotLater', { scheduled: on('2026-03-12') }),
    todo('slotPast', { scheduled: on('2026-03-01') }),
    todo('done', { dueDate: TODAY, done: true }),
  ]
  it.each<[TodoView, string[]]>([
    ['ALL', ['undated', 'overdue', 'dueToday', 'later', 'slotToday', 'slotLater', 'slotPast']],
    ['TODAY', ['overdue', 'dueToday', 'slotToday']],
    ['UPCOMING', ['later', 'slotLater']],
    ['OVERDUE', ['overdue']],
  ])('%s', (view, expected) => {
    expect(ids(todosInView(list, view, TODAY))).toEqual(expected)
  })
})

describe('search and category filter', () => {
  const list = [todo('a', { title: 'Buy Milk', categoryId: 'home' }), todo('b', { notes: 'oat MILK' }), todo('c')]
  it('searches title and notes ignoring case', () => {
    expect(ids(searchTodos(list, ' milk '))).toEqual(['a', 'b'])
    expect(searchTodos(list, '')).toBe(list)
  })
  it('filters by category', () => {
    expect(ids(filterByCategory(list, 'home'))).toEqual(['a'])
    expect(filterByCategory(list, '')).toBe(list)
  })
})

describe('sortTodos', () => {
  const list = [
    todo('a', { title: 'pear', priority: 'LOW', createdAt: '2026-03-01T00:00:00Z' }),
    todo('b', { title: 'Apple', dueDate: '2026-03-20', createdAt: '2026-03-03T00:00:00Z' }),
    todo('c', { title: 'mango', dueDate: '2026-03-05', priority: 'HIGH', createdAt: '2026-03-02T00:00:00Z' }),
    todo('d', { title: 'fig', priority: 'MEDIUM', createdAt: '2026-03-02T00:00:00Z' }),
  ]
  it('sorts by each key with a stable tie-break', () => {
    expect(ids(sortTodos(list, 'due'))).toEqual(['c', 'b', 'd', 'a'])
    expect(ids(sortTodos(list, 'priority'))).toEqual(['c', 'd', 'a', 'b'])
    expect(ids(sortTodos(list, 'created'))).toEqual(['b', 'c', 'd', 'a'])
    expect(ids(sortTodos(list, 'title'))).toEqual(['b', 'd', 'c', 'a'])
  })
})

describe('the default order', () => {
  it('is high first, then the earliest date, then the newest', () => {
    const list = [
      todo('old'),
      todo('new', { createdAt: '2026-03-02T00:00:00Z' }),
      todo('dated', { dueDate: '2026-03-20' }),
      todo('high', { priority: 'HIGH' }),
    ]
    expect(ids(applyFilters(list, DEFAULT_FILTERS, TODAY))).toEqual(['high', 'dated', 'new', 'old'])
  })
})

describe('countActiveFilters', () => {
  it('counts view, search, category and a sort other than the default', () => {
    expect(countActiveFilters({ ...DEFAULT_FILTERS, query: '  ' })).toBe(0)
    expect(countActiveFilters({ view: 'TODAY', query: 'a', categoryId: 'c', sort: 'title' })).toBe(4)
  })
})

describe('dueText', () => {
  it('says Overdue or Today, else the date', () => {
    expect(dueText(todo('a'), TODAY)).toBeNull()
    expect(dueText(todo('a', { dueDate: '2026-03-09' }), TODAY)).toBe('Overdue')
    expect(dueText(todo('a', { dueDate: TODAY }), TODAY)).toBe('Today')
    expect(dueText(todo('a', { dueDate: '2026-03-20' }), TODAY)).not.toContain('2026')
    expect(dueText(todo('a', { dueDate: '2027-03-20' }), TODAY)).toContain('2027')
  })
})

describe('isScheduled', () => {
  it('counts a block today or later, not a past one', () => {
    expect(isScheduled(todo('a', { scheduled: on(TODAY) }), TODAY)).toBe(true)
    expect(isScheduled(todo('a', { scheduled: on('2026-03-09') }), TODAY)).toBe(false)
    expect(isScheduled(todo('a'), TODAY)).toBe(false)
  })
})
