// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import AuthContext from '../../../context/AuthContext.ts'
import { ApiError } from '../../../lib/api.ts'
import { subscribeBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { deleteTodo } from '../api/todos.ts'
import TodoDeletionCard from './TodoDeletionCard.tsx'

vi.mock('../api/todos.ts', () => ({ deleteTodo: vi.fn() }))

it('deletes only on confirm, treats 404 as deleted and retries what is left', async () => {
  const published = vi.fn()
  const unsubscribe = subscribeBuddyChanges(published)
  vi.mocked(deleteTodo).mockImplementation(async (_userId, todoId) => {
    if (todoId === 'gone') throw new ApiError(404, 'To-do not found')
    if (todoId === 'flaky') throw new ApiError(500, 'boom')
  })
  const user = userEvent.setup()
  render(
    <AuthContext.Provider value={{ user: { id: 'u1', name: 'Tom' } }}>
      <TodoDeletionCard todos={[{ id: 'gone', title: 'Old' }, { id: 'flaky', title: 'Milk' }]} />
    </AuthContext.Provider>,
  )
  expect(deleteTodo).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText("Couldn't delete: Milk. Try again.")).toBeInTheDocument()
  expect(published).toHaveBeenLastCalledWith([{ scope: 'TODO' }])

  vi.mocked(deleteTodo).mockResolvedValue()
  await user.click(screen.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText('Deleted.')).toBeInTheDocument()
  expect(deleteTodo).toHaveBeenCalledTimes(3)
  unsubscribe()
})
