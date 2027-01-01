// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import TodoPage from './TodoPage.tsx'

const base = { notes: null, dueDate: null, priority: null, durationMinutes: null, categoryId: null, steps: [], done: false, completedAt: null, createdAt: '2026-01-01T00:00:00Z', scheduled: null }
vi.mock('../api/todos.ts', () => ({
  fetchTodos: async () => ({ todos: [{ ...base, id: '1', title: 'One' }, { ...base, id: '2', title: 'Two' }], limit: 500 }),
  fetchDoneTodos: async () => ({ todos: [], hasMore: false, total: 0 }),
  fetchTodo: async () => ({ ...base, id: '9', title: 'Linked' }),
  createTodo: async (_u: string, r: object) => ({ ...base, ...r, id: '3' }),
  updateTodo: async (_u: string, id: string, r: object) => ({ ...base, ...r, id }),
  setTodoDone: async (_u: string, id: string, done: boolean) => ({ ...base, id, title: 'One', done }),
  deleteTodo: async () => {},
  scheduleTodo: async (_u: string, id: string) => ({ ...base, id, title: 'x' }),
  unscheduleTodo: async (_u: string, id: string) => ({ ...base, id, title: 'x' }),
}))
vi.mock('../../task-category/hooks/useTaskCategories.ts', () => ({ useTaskCategories: () => ({ categories: [], status: 'ready', reload: () => {} }) }))
vi.mock('../../palette/hooks/usePalette.ts', () => ({ usePalette: () => ({ palette: null }) }))

it('keyboard journey: deep link, quick add with priority, steps, priority menu, finish and delete keep focus', async () => {
  const user = userEvent.setup()
  const shell = { user: { id: 'u' }, isMobile: false }
  render(
    <MemoryRouter initialEntries={['/todos?open=9']}>
      <Routes>
        <Route element={<Outlet context={shell} />}>
          <Route path="/todos" element={<TodoPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
  await screen.findByRole('dialog')
  expect(screen.getByLabelText('Title')).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).toBeNull()

  const input = screen.getByLabelText('Add a to-do')
  await user.click(screen.getByRole('button', { name: 'Add a priority' }))
  await user.type(input, 'Three{Enter}')
  await screen.findByRole('button', { name: 'Edit to-do: Three' })
  expect(screen.getByRole('img', { name: 'High priority' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Add a priority' })).toBeInTheDocument()
  expect(input).toHaveValue('')
  expect(input).toHaveFocus()

  await user.click(screen.getByRole('button', { name: 'Edit to-do: Two' }))
  await user.type(screen.getByLabelText('New step'), 'a{Enter}b')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByRole('img', { name: '0 of 2 steps done' })
  await waitFor(() => expect(screen.getByRole('button', { name: 'Edit to-do: Two' })).toHaveFocus())

  // The menu stays open after a priority pick; picking it again clears it.
  await user.click(screen.getByRole('button', { name: 'Options: Two' }))
  await user.click(screen.getByRole('button', { name: 'Low' }))
  await screen.findByRole('img', { name: 'Low priority' })
  expect(screen.getByRole('button', { name: 'Low' })).toHaveFocus()
  await user.click(screen.getByRole('button', { name: 'Low' }))
  await waitFor(() => expect(screen.queryByRole('img', { name: 'Low priority' })).toBeNull())
  await user.keyboard('{Escape}')

  await user.click(screen.getByRole('button', { name: 'Options: One' }))
  await user.click(screen.getByRole('button', { name: 'Mark as done' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Edit to-do: One' })).toBeNull())
  expect(document.activeElement?.getAttribute('aria-label')).toMatch(/^Edit to-do: /)

  await user.click(screen.getByRole('button', { name: 'Options: Two' }))
  await user.click(screen.getByRole('button', { name: 'Delete' }))
  await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Edit to-do: Two' })).toBeNull())
  expect(document.activeElement).not.toBe(document.body)
})
