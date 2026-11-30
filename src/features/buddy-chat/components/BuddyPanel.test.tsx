// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AuthContext from '../../../context/AuthContext.ts'
import { ApiError } from '../../../lib/api.ts'
import { createGoal } from '../../personal-target/api/goals.ts'
import { fetchBuddyHistory, sendBuddyMessage } from '../api/buddyChat.ts'
import type { BuddyChange } from '../types/buddyPage.ts'
import type { BuddyReply } from '../types/buddyReply.ts'
import { subscribeBuddyChanges } from '../utils/buddyChanges.ts'
import { setBuddyPage } from '../utils/buddyPageStore.ts'
import BuddyPanel from './BuddyPanel.tsx'

vi.mock('../api/buddyChat.ts')
vi.mock('../../personal-target/api/goals.ts', () => ({ createGoal: vi.fn(), updateGoal: vi.fn() }))

const history = vi.mocked(fetchBuddyHistory)
const send = vi.mocked(sendBuddyMessage)
const msg = (seq: number, role: 'user' | 'assistant', content: string) => ({ seq, role, content, createdAt: '2026-11-30T08:00:00Z' })
const reply = (text: string, extra: Partial<BuddyReply> = {}): BuddyReply => ({ reply: text, goalProposal: null, changes: [], ...extra })

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <AuthContext.Provider value={{ user: { id: 'u1', name: 'Tom' } }}>
      <MemoryRouter>
        <BuddyPanel userId="u1" open={open} onOpenChange={setOpen} />
      </MemoryRouter>
    </AuthContext.Provider>
  )
}

const openPanel = () => userEvent.click(screen.getByRole('button', { name: 'Open Buddy' }))

beforeEach(() => {
  vi.resetAllMocks()
  history.mockResolvedValue({ messages: [], hasMore: false, nextBefore: null })
  send.mockResolvedValue(reply('Hello back'))
  setBuddyPage({ kind: 'OTHER' })
})

afterEach(() => setBuddyPage({ kind: 'OTHER' }))

describe('BuddyPanel', () => {
  it('starts closed and loads nothing until opened', () => {
    render(<Harness />)
    expect(screen.getByRole('button', { name: 'Open Buddy' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('complementary', { name: 'Buddy' })).not.toBeInTheDocument()
    expect(history).not.toHaveBeenCalled()
  })

  it('opens with the stored history and focus in the message box', async () => {
    history.mockResolvedValue({ messages: [msg(1, 'user', 'earlier question'), msg(2, 'assistant', 'earlier answer')], hasMore: false, nextBefore: null })
    render(<Harness />)
    await openPanel()
    const log = screen.getByRole('log', { name: 'Buddy conversation' })
    expect(await screen.findByText('earlier answer')).toBeInTheDocument()
    expect(log).toHaveTextContent('earlier question')
    expect(screen.getByRole('textbox', { name: 'Message Buddy' })).toHaveFocus()
    expect(history).toHaveBeenCalledWith('u1', null)
  })

  it('sends the message with the page in view and shows the reply', async () => {
    setBuddyPage({ kind: 'TODAY', date: '2026-12-04' })
    render(<Harness />)
    await openPanel()
    await userEvent.type(screen.getByRole('textbox', { name: 'Message Buddy' }), 'hello{Enter}')
    expect(await screen.findByText('Hello back')).toBeInTheDocument()
    expect(screen.getByRole('log')).toHaveTextContent('hello')
    expect(send).toHaveBeenCalledWith('u1', 'hello', { kind: 'TODAY', date: '2026-12-04' })
  })

  it('sends the page that is in view at send time', async () => {
    render(<Harness />)
    await openPanel()
    const input = screen.getByRole('textbox', { name: 'Message Buddy' })
    await userEvent.type(input, 'one{Enter}')
    await screen.findByText('Hello back')
    setBuddyPage({ kind: 'PERSONAL_TARGET' })
    await userEvent.type(input, 'two{Enter}')
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2))
    expect(send.mock.calls.map((call) => call[2])).toEqual([{ kind: 'OTHER' }, { kind: 'PERSONAL_TARGET' }])
  })

  it('keeps the thread and unsent text across close and reopen; focus returns to the launcher', async () => {
    render(<Harness />)
    await openPanel()
    const input = screen.getByRole('textbox', { name: 'Message Buddy' })
    await userEvent.type(input, 'hi{Enter}')
    await screen.findByText('Hello back')
    await userEvent.type(input, 'unsent')
    await userEvent.click(screen.getByRole('button', { name: 'Close Buddy' }))
    expect(screen.getByRole('button', { name: 'Open Buddy' })).toHaveFocus()
    expect(input).not.toBeVisible()
    await openPanel()
    expect(screen.getByText('Hello back')).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Message Buddy' })).toHaveValue('unsent')
    expect(history).toHaveBeenCalledTimes(1)
  })

  it('Escape closes the panel', async () => {
    render(<Harness />)
    await openPanel()
    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Open Buddy' })).toHaveFocus()
  })

  it('shows a send failure as an error bubble', async () => {
    send.mockRejectedValue(new ApiError(503, 'Buddy is unavailable right now'))
    render(<Harness />)
    await openPanel()
    await userEvent.type(screen.getByRole('textbox', { name: 'Message Buddy' }), 'hi{Enter}')
    expect(await screen.findByText(/Buddy is unavailable right now/)).toBeInTheDocument()
  })

  it('caps the message at 2000 characters', async () => {
    render(<Harness />)
    await openPanel()
    expect(screen.getByRole('textbox', { name: 'Message Buddy' })).toHaveAttribute('maxlength', '2000')
  })

  it('loads the older page and keeps the order', async () => {
    history.mockResolvedValueOnce({ messages: [msg(3, 'user', 'third'), msg(4, 'assistant', 'fourth')], hasMore: true, nextBefore: 3 })
    history.mockResolvedValueOnce({ messages: [msg(1, 'user', 'first'), msg(2, 'assistant', 'second')], hasMore: false, nextBefore: null })
    render(<Harness />)
    await openPanel()
    await userEvent.click(await screen.findByRole('button', { name: 'Show earlier messages' }))
    await screen.findByText('first')
    expect(history).toHaveBeenLastCalledWith('u1', 3)
    const order = ['first', 'second', 'third', 'fourth'].map((text) => screen.getByText(text))
    order.slice(1).forEach((node, index) => {
      expect(order[index].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })
  })

  it('publishes the changes of a reply once, including a fallback reply', async () => {
    const changes: BuddyChange[] = [{ scope: 'DAY', date: '2026-12-04' }]
    send.mockResolvedValue(reply('Added "Yoga" at 18:00.', { changes }))
    const listener = vi.fn()
    const unsubscribe = subscribeBuddyChanges(listener)
    render(<Harness />)
    await openPanel()
    await userEvent.type(screen.getByRole('textbox', { name: 'Message Buddy' }), 'add yoga{Enter}')
    await screen.findByText(/Added "Yoga"/)
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith(changes)
    unsubscribe()
  })

  it('publishes GOALS when a goal card is confirmed', async () => {
    vi.mocked(createGoal).mockResolvedValue({ goal: { id: 'g1', goal: 'Sleep early', howToHelp: null, createdAt: '', updatedAt: '' }, review: null })
    send.mockResolvedValue(reply('How about this goal?', {
      goalProposal: { action: 'ADD', goalId: null, goal: 'Sleep early', howToHelp: null, current: null },
    }))
    const listener = vi.fn()
    const unsubscribe = subscribeBuddyChanges(listener)
    render(<Harness />)
    await openPanel()
    await userEvent.type(screen.getByRole('textbox', { name: 'Message Buddy' }), 'help me sleep{Enter}')
    await userEvent.click(await screen.findByRole('button', { name: 'Confirm' }))
    await waitFor(() => expect(listener).toHaveBeenCalledWith([{ scope: 'GOALS' }]))
    unsubscribe()
  })
})
