import { useCallback, useEffect, useState } from 'react'
import { fetchDoneTodos } from '../api/todos.ts'
import type { Todo } from '../types/todo.ts'

/**
 * Completed to-dos, last completed first, loaded in parts while `isActive`.
 * Every loaded page is fetched again on a change, so a removal can't shift one out of sight.
 */
export function useDoneTodos(userId: string | undefined, isActive: boolean) {
  const [todos, setTodos] = useState<Todo[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [pageCount, setPageCount] = useState(1)
  const [reloadCount, setReloadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    if (!userId || !isActive) return
    let isCurrent = true
    setIsLoading(true)
    setHasFailed(false)
    Promise.all(Array.from({ length: pageCount }, (_, page) => fetchDoneTodos(userId, page)))
      .then((pages) => {
        if (!isCurrent) return
        setTodos(pages.flatMap((page) => page.todos))
        setHasMore(pages[pages.length - 1].hasMore)
      })
      .catch(() => isCurrent && setHasFailed(true))
      .finally(() => isCurrent && setIsLoading(false))
    return () => {
      isCurrent = false
    }
  }, [userId, isActive, pageCount, reloadCount])

  const showMore = useCallback(() => setPageCount((count) => count + 1), [])
  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  return { todos, hasMore, isLoading, hasFailed, showMore, reload }
}
