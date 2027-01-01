import { useCallback, useEffect, useState } from 'react'
import { fetchDoneTodos } from '../api/todos.ts'
import type { Todo } from '../types/todo.ts'

/**
 * Completed to-dos, last completed first, loaded in parts.
 * Every loaded page is fetched again on a change, so a removal can't shift one out of sight.
 */
export function useDoneTodos(userId: string | undefined) {
  const [todos, setTodos] = useState<Todo[]>([])
  const [hasMore, setHasMore] = useState(false)
  /** Of all done to-dos; null until the first load. */
  const [total, setTotal] = useState<number | null>(null)
  const [pageCount, setPageCount] = useState(1)
  const [reloadCount, setReloadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    if (!userId) return
    let isCurrent = true
    setIsLoading(true)
    setHasFailed(false)
    Promise.all(Array.from({ length: pageCount }, (_, page) => fetchDoneTodos(userId, page)))
      .then((pages) => {
        if (!isCurrent) return
        setTodos(pages.flatMap((page) => page.todos))
        setHasMore(pages[pages.length - 1].hasMore)
        setTotal(pages[0].total)
      })
      .catch(() => isCurrent && setHasFailed(true))
      .finally(() => isCurrent && setIsLoading(false))
    return () => {
      isCurrent = false
    }
  }, [userId, pageCount, reloadCount])

  const showMore = useCallback(() => setPageCount((count) => count + 1), [])
  const reload = useCallback(() => setReloadCount((count) => count + 1), [])

  return { todos, hasMore, total, isLoading, hasFailed, showMore, reload }
}
