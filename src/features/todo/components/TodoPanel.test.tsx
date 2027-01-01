// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { ApiError } from '../../../lib/api.ts'
import { deleteTodo, fetchTodos, scheduleTodo, setTodoDone, updateTodo } from '../api/todos.ts'
import TodoPanel from './TodoPanel.tsx'

vi.mock('../api/todos.ts', () => ({ deleteTodo: vi.fn(), fetchTodos: vi.fn(), scheduleTodo: vi.fn(), setTodoDone: vi.fn(), updateTodo: vi.fn() }))
vi.mock('../../task-category/hooks/useTaskCategories.ts', () => ({ useTaskCategories: () => ({ categories: [], status: 'ready', reload: vi.fn() }) }))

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

const renderPanel = () => {
  const change = <T,>(action: () => Promise<T>) => action()
  render(<TodoPanel id="panel" userId="u" date="2099-01-01" canDrag revision={1} change={change} onDropDraftChange={vi.fn()} />, { wrapper: MemoryRouter })
  return userEvent.setup()
}

it('finishes a to-do from its menu; a finished one stays, crossed out, with Undo', async () => {
  vi.mocked(setTodoDone).mockImplementation(async (_userId, _todoId, done) => ({ ...todo, done }))
  const user = renderPanel()

  await user.click(await screen.findByRole('button', { name: 'Options: Report' }))
  await user.click(screen.getByRole('button', { name: 'Mark as done' }))
  const finished = await screen.findByRole('list', { name: 'Just finished' })
  expect(within(finished).getByText('Report')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Edit to-do: Report' })).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Undo: Report' }))
  expect(await screen.findByRole('button', { name: 'Edit to-do: Report' })).toBeInTheDocument()
  expect(screen.queryByRole('list', { name: 'Just finished' })).toBeNull()
  expect(setTodoDone).toHaveBeenLastCalledWith('u', '1', false)
})

it('opens a clicked to-do to edit or delete it, without finishing it', async () => {
  vi.mocked(setTodoDone).mockClear()
  vi.mocked(updateTodo).mockImplementation(async (_userId, _todoId, request) => ({ ...todo, ...request }))
  vi.mocked(deleteTodo).mockResolvedValue(undefined)
  const user = renderPanel()

  await user.click(await screen.findByRole('button', { name: 'Edit to-do: Report' }))
  const title = screen.getByRole('textbox', { name: 'Title' })
  await user.clear(title)
  await user.type(title, 'Long report{Enter}')
  await user.click(await screen.findByRole('button', { name: 'Edit to-do: Long report' }))
  expect(setTodoDone).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Delete' }))
  await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText('No open to-dos.')).toBeInTheDocument()
  expect(deleteTodo).toHaveBeenCalledWith('u', '1')
  expect(screen.getByLabelText('Add a to-do')).toHaveFocus()
})
