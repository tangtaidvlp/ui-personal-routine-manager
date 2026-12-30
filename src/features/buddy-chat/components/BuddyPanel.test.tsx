// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AuthContext from '../../../context/AuthContext.ts'
import { ApiError } from '../../../lib/api.ts'
import { createGoal } from '../../personal-target/api/goals.ts'
import { fetchBuddyHistory, sendBuddyMessage } from '../api/buddyChat.ts'
import type { BuddyChange } from '../types/buddyPage.ts'
import type { BuddyReply } from '../types/buddyReply.ts'
import { subscribeBuddyChanges } from '../utils/buddyChanges.ts'
import { publishBuddyMessage } from '../utils/buddyMessages.ts'
import { setBuddyPage } from '../utils/buddyPageStore.ts'
import BuddyPanel from './BuddyPanel.tsx'

vi.mock('../api/buddyChat.ts')
vi.mock('../../personal-target/api/goals.ts', () => ({ createGoal: vi.fn(), updateGoal: vi.fn() }))

const history = vi.mocked(fetchBuddyHistory)
const send = vi.mocked(sendBuddyMessage)
const msg = (seq: number, role: 'user' | 'assistant', content: string) => ({ seq, role, content, createdAt: '2026-11-30T08:00:00Z' })
const reply = (text: string, extra: Partial<BuddyReply> = {}): BuddyReply => ({ reply: text, goalProposal: null, changes: [], todoDeletion: [], ...extra })

function Harness({ isMobile = false }: { isMobile?: boolean }) {
  const [open, setOpen] = useState(false)
  const [auto, setAuto] = useState(false)
  const launcherRef = useRef<HTMLButtonElement>(null)
  return (
    <AuthContext.Provider value={{ user: { id: 'u1', name: 'Tom' } }}>
      <MemoryRouter>
        {/* The shell renders the launcher only while the panel is closed. */}
        {open ? null : (
          <button ref={launcherRef} type="button" aria-expanded={false} onClick={() => setOpen(true)}>Open Buddy</button>
        )}
        <BuddyPanel launcherRef={launcherRef} userId="u1" open={open} onOpenChange={(value) => { setAuto(false); setOpen(value) }} auto={auto} isMobile={isMobile} />
        <button type="button" onClick={() => { setAuto(true); setOpen(true) }}>auto open</button>
        <input aria-label="page field" />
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
    await userEvent.click(screen.getByRole('button', { name: 'Hide Buddy' }))
    expect(screen.getByRole('button', { name: 'Open Buddy' })).toHaveFocus()
    expect(input).not.toBeVisible()
    await openPanel()
    expect(screen.getByText('Hello back')).toBeVisible()
    expect(screen.getByRole('textbox', { name: 'Message Buddy' })).toHaveValue('unsent')
    expect(history).toHaveBeenCalledTimes(1)
  })

  it('opens as a dialog card on a phone and keeps the unsent text when closed', async () => {
    render(<Harness isMobile />)
    await openPanel()
    await userEvent.type(screen.getByRole('textbox', { name: 'Message Buddy' }), 'unsent')
    fireEvent(screen.getByRole('dialog', { name: 'Buddy' }), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog', { name: 'Buddy' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open Buddy' })).toHaveFocus()
    await openPanel()
    expect(screen.getByRole('textbox', { name: 'Message Buddy' })).toHaveValue('unsent')
    expect(history).toHaveBeenCalledTimes(1)
  })

  it('sends a thumbs-up from an empty field, shown large; typing turns the thumb into Send', async () => {
    render(<Harness />)
    await openPanel()
    const input = screen.getByRole('textbox', { name: 'Message Buddy' })
    await userEvent.type(input, '{Enter}')
    expect(send).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Send a thumbs up' }))
    expect(send).toHaveBeenCalledWith('u1', '👍', { kind: 'OTHER' })
    expect(await screen.findByRole('img', { name: 'You sent a thumbs up' })).toBeInTheDocument()
    await userEvent.type(input, 'a')
    expect(screen.getByRole('button', { name: 'Send message' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Send a thumbs up' })).not.toBeInTheDocument()
  })

  it('adds a smile at the cursor and keeps focus in the field', async () => {
    render(<Harness />)
    await openPanel()
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Message Buddy' })
    await userEvent.type(input, 'ab')
    input.setSelectionRange(1, 1)
    await userEvent.click(screen.getByRole('button', { name: 'Add a smile' }))
    expect(input).toHaveValue('a🙂b')
    expect(input).toHaveFocus()
    await userEvent.keyboard('c')
    expect(input).toHaveValue('a🙂cb')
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

  describe('morning check-in (F023)', () => {
    const checkIn = (seq: number) => ({ seq, role: 'assistant' as const, content: `Morning ${seq}`, createdAt: '2026-12-01T08:00:00Z' })

    it('auto-open shows the check-in from history and leaves focus alone on a wide screen', async () => {
      history.mockResolvedValue({ messages: [checkIn(41)], hasMore: false, nextBefore: null })
      render(<Harness />)
      screen.getByRole('textbox', { name: 'page field' }).focus()
      publishBuddyMessage(checkIn(41))
      await userEvent.click(screen.getByRole('button', { name: 'auto open' }))
      expect(await screen.findByText('Morning 41')).toBeInTheDocument()
      expect(screen.getByRole('log')).toHaveTextContent('Morning 41')
      expect(screen.getByRole('textbox', { name: 'Message Buddy' })).not.toHaveFocus()
    })

    it('auto-open on a phone moves focus to Close Buddy', async () => {
      render(<Harness isMobile />)
      await userEvent.click(screen.getByRole('button', { name: 'auto open' }))
      expect(screen.getByRole('button', { name: 'Close Buddy' })).toHaveFocus()
    })

    it('shows a published message once when history has it, and appends a newer one', async () => {
      history.mockResolvedValue({ messages: [checkIn(41)], hasMore: false, nextBefore: null })
      render(<Harness />)
      await openPanel()
      expect(await screen.findByText('Morning 41')).toBeInTheDocument()
      act(() => publishBuddyMessage(checkIn(41)))
      act(() => publishBuddyMessage(checkIn(42)))
      expect(await screen.findByText('Morning 42')).toBeInTheDocument()
      expect(screen.getAllByText('Morning 41')).toHaveLength(1)
    })

    it('keeps a message published while the first history page loads, once', async () => {
      let resolve!: (page: Awaited<ReturnType<typeof fetchBuddyHistory>>) => void
      history.mockReturnValue(new Promise((r) => { resolve = r }))
      render(<Harness />)
      await openPanel()
      act(() => publishBuddyMessage(checkIn(42)))
      expect(screen.getByText('Morning 42')).toBeInTheDocument()
      await act(async () => resolve({ messages: [checkIn(40), checkIn(41)], hasMore: false, nextBefore: null }))
      expect(await screen.findByText('Morning 41')).toBeInTheDocument()
      expect(screen.getAllByText('Morning 42')).toHaveLength(1)
      const text = screen.getByRole('log').textContent ?? ''
      expect(text.indexOf('Morning 41')).toBeLessThan(text.indexOf('Morning 42'))
    })
  })
})
