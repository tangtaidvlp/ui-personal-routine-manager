// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { ApiError } from '../../../lib/api.ts'
import { createTaskCategory, deleteTaskCategory, fetchTaskCategories } from '../api/taskCategories.ts'
import { useTaskCategories } from './useTaskCategories.ts'

vi.mock('../api/taskCategories.ts', () => ({
  fetchTaskCategories: vi.fn(),
  createTaskCategory: vi.fn(),
  updateTaskCategory: vi.fn(),
  deleteTaskCategory: vi.fn(),
}))

const input = { name: 'Work', includes: '', purpose: '', color: null }

beforeEach(() => {
  vi.mocked(fetchTaskCategories).mockReset().mockResolvedValueOnce([])
  vi.mocked(createTaskCategory).mockReset().mockResolvedValue({} as never)
  vi.mocked(deleteTaskCategory).mockReset().mockResolvedValue(undefined)
})

describe('useTaskCategories writes', () => {
  it('create resolves when the write succeeds but the reload fails, and the list shows the error', async () => {
    const { result } = renderHook(() => useTaskCategories('u1'))
    await waitFor(() => expect(result.current.status).toBe('ready'))
    vi.mocked(fetchTaskCategories).mockRejectedValue(new ApiError(500, 'down'))

    await act(async () => {
      await expect(result.current.create(input)).resolves.toBeUndefined()
    })
    await waitFor(() => expect(result.current.status).toBe('error'))
  })

  it('remove resolves when the write succeeds but the reload fails', async () => {
    const { result } = renderHook(() => useTaskCategories('u1'))
    await waitFor(() => expect(result.current.status).toBe('ready'))
    vi.mocked(fetchTaskCategories).mockRejectedValue(new ApiError(500, 'down'))

    await act(async () => {
      await expect(result.current.remove('c1')).resolves.toBeUndefined()
    })
  })

  it('create still throws when the write fails', async () => {
    const { result } = renderHook(() => useTaskCategories('u1'))
    await waitFor(() => expect(result.current.status).toBe('ready'))
    vi.mocked(createTaskCategory).mockRejectedValue(new ApiError(409, 'Name taken'))

    await act(async () => {
      await expect(result.current.create(input)).rejects.toThrow('Name taken')
    })
  })
})
