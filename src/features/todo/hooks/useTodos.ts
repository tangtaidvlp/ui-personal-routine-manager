import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../../../lib/api.ts'
import { createTodo, deleteTodo, fetchTodos, scheduleTodo, setTodoDone, unscheduleTodo, updateTodo } from '../api/todos.ts'
import type { Todo, TodoRequest } from '../types/todo.ts'
import { DEFAULT_TODO_LIMIT } from '../utils/todoRules.ts'

export const UPDATE_FAILED = "Couldn't update the to-do. Please try again."
export const TODO_GONE = 'That to-do no longer exists. The list was refreshed.'

type Status = 'loading' | 'ready' | 'error'

/** The saved to-do replaces its old copy; a done one leaves the open list, a reopened one joins it. */
function applySaved(todos: Todo[], saved: Todo): Todo[] {
  if (saved.done) return todos.filter((todo) => todo.id !== saved.id)
  if (!todos.some((todo) => todo.id === saved.id)) return [saved, ...todos]
  return todos.map((todo) => (todo.id === saved.id ? saved : todo))
}

/**
 * The user's open to-dos. Writes throw ApiError; on a 404 the list is reloaded first
 * and the error carries TODO_GONE.
 */
export function useTodos(userId: string | undefined) {
  const [todos, setTodos] = useState<Todo[]>([])
  const [limit, setLimit] = useState(DEFAULT_TODO_LIMIT)
  const [status, setStatus] = useState<Status>('loading')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (!userId) {
      setStatus('error')
      return
    }
    let isActive = true
    setStatus('loading')
    fetchTodos(userId)
      .then((list) => {
        if (!isActive) return
        setTodos(list.todos)
        setLimit(list.limit)
        setStatus('ready')
      })
      .catch(() => isActive && setStatus('error'))
    return () => {
      isActive = false
    }
  }, [userId, retryCount])

  const retry = useCallback(() => setRetryCount((count) => count + 1), [])

  /** Reloads without the loading state; a failure keeps the list shown. */
  const refresh = useCallback(async () => {
    if (!userId) return
    try {
      const list = await fetchTodos(userId)
      setTodos(list.todos)
      setLimit(list.limit)
    } catch (err) {
      console.error('Failed to refresh to-dos:', err)
    }
  }, [userId])

  const write = async <T,>(action: (id: string) => Promise<T>): Promise<T> => {
    try {
      return await action(userId as string)
    } catch (err) {
      if (!(err instanceof ApiError) || err.status !== 404) throw err
      await refresh()
      throw new ApiError(404, TODO_GONE)
    }
  }

  const save = async (action: (id: string) => Promise<Todo>) => {
    const saved = await write(action)
    setTodos((current) => applySaved(current, saved))
  }

  const create = (request: TodoRequest) => save((id) => createTodo(id, request))
  const update = (todoId: string, request: TodoRequest) => save((id) => updateTodo(id, todoId, request))
  const setDone = (todoId: string, done: boolean) => save((id) => setTodoDone(id, todoId, done))
  const schedule = (todoId: string, date: string, startTime: string) => save((id) => scheduleTodo(id, todoId, date, startTime))
  const unschedule = (todoId: string) => save((id) => unscheduleTodo(id, todoId))
  const remove = async (todoId: string) => {
    await write((id) => deleteTodo(id, todoId))
    setTodos((current) => current.filter((todo) => todo.id !== todoId))
  }

  return { todos, limit, status, retry, refresh, create, update, setDone, schedule, unschedule, remove }
}
