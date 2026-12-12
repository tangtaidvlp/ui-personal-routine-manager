import { useCallback, useEffect, useState } from 'react'
import { createTaskCategory, deleteTaskCategory, fetchTaskCategories, updateTaskCategory } from '../api/taskCategories.ts'
import { clearCategoryInUndoHistory } from '../../undo/hooks/useUndoRedo.ts'
import type { TaskCategory, TaskCategoryInput } from '../types/taskCategory.ts'

type Status = 'loading' | 'ready' | 'error'

/** The user's categories (F026). Writes reload the list; only a failed write throws (ApiError), a failed reload shows the error state. */
export function useTaskCategories(userId: string | undefined) {
  const [categories, setCategories] = useState<TaskCategory[]>([])
  const [status, setStatus] = useState<Status>('loading')
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    if (!userId) {
      setStatus('error')
      return
    }
    let active = true
    setStatus('loading')
    fetchTaskCategories(userId)
      .then((list) => {
        if (!active) return
        setCategories(list)
        setStatus('ready')
      })
      .catch(() => active && setStatus('error'))
    return () => {
      active = false
    }
  }, [userId, reloadCount])

  const reload = useCallback(() => setReloadCount((n) => n + 1), [])

  // Reload without the loading state, so an open form isn't closed.
  // A failed reload is not a failed write: fall back to the loading/error state, don't throw.
  const refresh = async () => {
    try {
      setCategories(await fetchTaskCategories(userId as string))
    } catch {
      reload()
    }
  }

  const create = async (input: TaskCategoryInput) => {
    await createTaskCategory(userId as string, input)
    await refresh()
  }
  const update = async (id: string, input: TaskCategoryInput) => {
    await updateTaskCategory(userId as string, id, input)
    await refresh()
  }
  const remove = async (id: string) => {
    await deleteTaskCategory(userId as string, id)
    clearCategoryInUndoHistory(id)
    await refresh()
  }

  return { categories, status, reload, create, update, remove }
}
