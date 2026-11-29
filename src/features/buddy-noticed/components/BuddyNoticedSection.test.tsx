// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearAllNoticedItems, clearNoticedItem, fetchNoticedItems } from '../api/noticedItems.ts'
import BuddyNoticedSection from './BuddyNoticedSection.tsx'

vi.mock('../api/noticedItems.ts')

const items = [
  { id: 'a', kind: 'REPEATED_DROP', text: 'Run 6:00 slipped on 4 of 7 days.', noticedOn: '2026-11-17' },
  { id: 'b', kind: 'ALWAYS_DONE', text: 'Read got done every day.', noticedOn: '2026-11-16' },
]

beforeEach(() => {
  vi.mocked(fetchNoticedItems).mockResolvedValue(items)
  vi.mocked(clearNoticedItem).mockResolvedValue(undefined)
  vi.mocked(clearAllNoticedItems).mockResolvedValue(undefined)
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe('BuddyNoticedSection', () => {
  it('lists the items with their date', async () => {
    render(<BuddyNoticedSection userId="u1" />)
    expect(await screen.findByText('Run 6:00 slipped on 4 of 7 days.')).toBeInTheDocument()
    expect(screen.getByText('Read got done every day.')).toBeInTheDocument()
    expect(screen.getByText('Noticed 17 Nov')).toBeInTheDocument()
  })

  it('shows the empty state', async () => {
    vi.mocked(fetchNoticedItems).mockResolvedValue([])
    render(<BuddyNoticedSection userId="u1" />)
    expect(await screen.findByText(/Nothing noticed yet/)).toBeInTheDocument()
  })

  it('clearing one item removes it', async () => {
    const user = userEvent.setup()
    render(<BuddyNoticedSection userId="u1" />)
    await user.click(await screen.findByRole('button', { name: 'Clear: Read got done every day.' }))
    await waitFor(() => expect(screen.queryByText('Read got done every day.')).not.toBeInTheDocument())
    expect(clearNoticedItem).toHaveBeenCalledWith('u1', 'b')
    expect(screen.getByText('Run 6:00 slipped on 4 of 7 days.')).toBeInTheDocument()
  })

  it('a failed clear restores the item and shows the error', async () => {
    vi.mocked(clearNoticedItem).mockRejectedValue(new Error('500'))
    const user = userEvent.setup()
    render(<BuddyNoticedSection userId="u1" />)
    await user.click(await screen.findByRole('button', { name: 'Clear: Read got done every day.' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Couldn't clear that/)
    expect(screen.getByText('Read got done every day.')).toBeInTheDocument()
  })

  it('"Clear all" empties the list after confirming', async () => {
    const user = userEvent.setup()
    render(<BuddyNoticedSection userId="u1" />)
    await user.click(await screen.findByRole('button', { name: 'Clear all' }))
    expect(clearAllNoticedItems).not.toHaveBeenCalled()
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Clear all' }))
    expect(await screen.findByText(/Nothing noticed yet/)).toBeInTheDocument()
    expect(clearAllNoticedItems).toHaveBeenCalledWith('u1')
  })

  it('shows an error with retry when loading fails', async () => {
    vi.mocked(fetchNoticedItems).mockRejectedValueOnce(new Error('offline'))
    const user = userEvent.setup()
    render(<BuddyNoticedSection userId="u1" />)
    await user.click(await screen.findByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('Read got done every day.')).toBeInTheDocument()
  })
})
