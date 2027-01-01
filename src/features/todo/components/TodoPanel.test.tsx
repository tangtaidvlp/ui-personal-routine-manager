// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { ApiError } from '../../../lib/api.ts'
import { fetchTodos, scheduleTodo, setTodoDone } from '../api/todos.ts'
import TodoPanel from './TodoPanel.tsx'

vi.mock('../api/todos.ts', () => ({ fetchTodos: vi.fn(), scheduleTodo: vi.fn(), setTodoDone: vi.fn() }))

const todo = { id: '1', title: 'Report', notes: null, dueDate: null, priority: null, durationMinutes: 45, categoryId: null, steps: [], done: false, completedAt: null, createdAt: '', scheduled: null }

beforeEach(() => {
  vi.mocked(fetchTodos).mockResolvedValue({ todos: [todo], limit: 500 })
})

it('fetches once per revision, offers a drop draft and shows a refused drop', async () => {
  vi.mocked(scheduleTodo).mockRejectedValue(new ApiError(409, 'Time slot is full.'))
  const change = <T,>(action: () => Promise<T>) => action()
  const onDraft = vi.fn()
  const panel = (revision: number) => <TodoPanel id="panel" userId="u" date="2099-01-01" canDrag revision={revision} change={change} onDropDraftChange={onDraft} />
  const view = render(panel(1), { wrapper: MemoryRouter })
  const row = (await screen.findByText('Report')).closest('li') as HTMLElement
  expect(fetchTodos).toHaveBeenCalledTimes(1)

  view.rerender(panel(2))
  await waitFor(() => expect(fetchTodos).toHaveBeenCalledTimes(2))

  fireEvent.dragStart(row, { dataTransfer: { setData: vi.fn() } })
  const draft = onDraft.mock.lastCall?.[0]
  expect(draft.durationMinutes).toBe(45)
  draft.onDrop('14:00')
  expect(await screen.findByText('Time slot is full.')).toBeInTheDocument()
  expect(scheduleTodo).toHaveBeenCalledWith('u', '1', '2099-01-01', '14:00')
})

it('keeps a finished to-do, crossed out and focused, until clicked again', async () => {
  vi.mocked(setTodoDone).mockImplementation(async (_userId, _todoId, done) => ({ ...todo, done }))
  const change = <T,>(action: () => Promise<T>) => action()
  render(<TodoPanel id="panel" userId="u" date="2099-01-01" canDrag revision={1} change={change} onDropDraftChange={vi.fn()} />, { wrapper: MemoryRouter })
  const user = userEvent.setup()

  await user.click(await screen.findByRole('button', { name: 'Report', pressed: false }))
  const finished = await screen.findByRole('button', { name: 'Report', pressed: true })
  expect(finished).toHaveFocus()
  expect(screen.queryByRole('button', { name: 'Options: Report' })).toBeNull()

  await user.click(finished)
  expect(await screen.findByRole('button', { name: 'Report', pressed: false })).toBeInTheDocument()
  expect(setTodoDone).toHaveBeenLastCalledWith('u', '1', false)
})
