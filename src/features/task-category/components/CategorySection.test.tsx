// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../../lib/api.ts'
import { createTaskCategory, deleteTaskCategory, fetchTaskCategories, updateTaskCategory } from '../api/taskCategories.ts'
import CategorySection from './CategorySection.tsx'

vi.mock('../api/taskCategories.ts')
vi.mock('../../palette/hooks/usePalette.ts', () => ({
  usePalette: () => ({
    palette: [
      { id: 'blue', label: 'Blue', light: { accent: 'x', bg: 'x' }, dark: { accent: 'x', bg: 'x' } },
      { id: 'green', label: 'Green', light: { accent: 'x', bg: 'x' }, dark: { accent: 'x', bg: 'x' } },
    ],
  }),
}))

const work = { id: 'c1', name: 'Work', includes: 'Coding', purpose: null, color: 'blue' }

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(fetchTaskCategories).mockResolvedValue([work])
})

describe('CategorySection', () => {
  it('lists categories, then adds one and shows the server error on a duplicate', async () => {
    const user = userEvent.setup()
    render(<CategorySection userId="u1" />)
    expect(await screen.findByRole('button', { name: 'Change category: Work' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add a category' }))
    vi.mocked(createTaskCategory).mockRejectedValueOnce(new ApiError(409, 'Category name already exists'))
    await user.type(screen.getByLabelText('Category name'), 'work')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Category name already exists')

    vi.mocked(createTaskCategory).mockResolvedValueOnce({ id: 'c2', name: 'Work2', includes: null, purpose: null, color: 'blue' })
    vi.mocked(fetchTaskCategories).mockResolvedValue([work, { id: 'c2', name: 'Work2', includes: null, purpose: null, color: 'blue' }])
    await user.clear(screen.getByLabelText('Category name'))
    await user.type(screen.getByLabelText('Category name'), 'Work2')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('button', { name: 'Change category: Work2' })).toBeInTheDocument()
  })

  it('edits a category in its dialog', async () => {
    const user = userEvent.setup()
    vi.mocked(updateTaskCategory).mockResolvedValue({ ...work, name: 'Job' })
    render(<CategorySection userId="u1" />)
    await user.click(await screen.findByRole('button', { name: 'Change category: Work' }))
    expect(screen.getByLabelText('Includes (optional)')).toHaveValue('Coding')
    await user.clear(screen.getByLabelText('Category name'))
    await user.type(screen.getByLabelText('Category name'), 'Job')
    await user.click(screen.getByRole('radio', { name: 'Green' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(updateTaskCategory).toHaveBeenCalledWith('u1', 'c1', { name: 'Job', includes: 'Coding', purpose: '', color: 'green' }))
  })

  it('confirms before deleting and warns that tasks become uncategorised', async () => {
    const user = userEvent.setup()
    vi.mocked(deleteTaskCategory).mockResolvedValue()
    render(<CategorySection userId="u1" />)
    await user.click(await screen.findByRole('button', { name: 'Change category: Work' }))
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveTextContent('Tasks in it become uncategorised')
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(deleteTaskCategory).toHaveBeenCalledWith('u1', 'c1'))
  })

  it('shows a retry when loading fails', async () => {
    vi.mocked(fetchTaskCategories).mockRejectedValueOnce(new ApiError(500, 'boom'))
    render(<CategorySection userId="u1" />)
    expect(await screen.findByText("Couldn't load your categories.")).toBeInTheDocument()
  })
})
