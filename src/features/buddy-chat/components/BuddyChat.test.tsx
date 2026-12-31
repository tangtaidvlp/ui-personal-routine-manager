// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { fetchBuddyHistory, sendBuddyMessage } from '../api/buddyChat.ts'
import BuddyChat from './BuddyChat.tsx'

vi.mock('../api/buddyChat.ts')
vi.mock('../../app-events/api/appEvents.ts')

const SUGGESTION = 'I wake up at 7:00'

describe('BuddyChat suggestion', () => {
  it('is offered on an empty conversation, sends its text and goes away', async () => {
    vi.mocked(fetchBuddyHistory).mockResolvedValue({ messages: [], hasMore: false, nextBefore: null })
    vi.mocked(sendBuddyMessage).mockResolvedValue({ reply: 'Done', goalProposal: null, changes: [], todoDeletion: [] })
    render(<BuddyChat userId="u1" greeting={['Hi', 'Tell me']} suggestion={SUGGESTION} />)

    await userEvent.click(await screen.findByRole('button', { name: SUGGESTION }))

    expect(sendBuddyMessage).toHaveBeenCalledWith('u1', SUGGESTION, expect.anything())
    expect(screen.queryByRole('button', { name: SUGGESTION })).not.toBeInTheDocument()
    expect(await screen.findByText('Done')).toBeInTheDocument()
  })
})
