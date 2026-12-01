// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AuthContext from '../../context/AuthContext.ts'
import { fetchBuddyHistory } from '../../features/buddy-chat/api/buddyChat.ts'
import { postCheckIn } from '../../features/buddy-chat/api/buddyCheckIn.ts'
import AppShell from './AppShell.tsx'
import { BUDDY_OPEN_KEY } from './buddyPreference.ts'

vi.mock('../../features/buddy-chat/api/buddyChat.ts')
vi.mock('../../features/buddy-chat/api/buddyCheckIn.ts')

function setViewport(mobile: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: mobile && query.includes('max-width'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
}

function renderShell() {
  return render(
    <AuthContext.Provider value={{ user: { id: 'u1', name: 'Tom', email: 'tom@example.com' } }}>
      <MemoryRouter initialEntries={['/today']}>
        <Routes>
          <Route element={<AppShell onLogout={() => {}} />}>
            <Route path="/today" element={<p>Board</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  vi.mocked(fetchBuddyHistory).mockResolvedValue({ messages: [], hasMore: false, nextBefore: null })
  vi.mocked(postCheckIn).mockResolvedValue({ posted: false } as Awaited<ReturnType<typeof postCheckIn>>)
})

afterEach(() => vi.resetAllMocks())

describe('Buddy panel default and memory (F024)', () => {
  it('is open by default on a wide screen, without taking focus', () => {
    setViewport(false)
    renderShell()
    expect(screen.getByRole('complementary', { name: 'Buddy' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Hide Buddy' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.queryByRole('button', { name: 'Open Buddy' })).not.toBeInTheDocument()
    expect(document.body).toHaveFocus()
  })

  it('stays hidden after a remount once the user hid it, and the launcher shows it again', async () => {
    setViewport(false)
    const first = renderShell()
    await userEvent.click(screen.getByRole('button', { name: 'Hide Buddy' }))
    expect(window.localStorage.getItem(BUDDY_OPEN_KEY)).toBe('false')
    first.unmount()

    renderShell()
    expect(screen.queryByRole('complementary', { name: 'Buddy' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Open Buddy' }))
    expect(screen.getByRole('complementary', { name: 'Buddy' })).toBeVisible()
    expect(window.localStorage.getItem(BUDDY_OPEN_KEY)).toBe('true')
  })

  it('is closed by default on a phone, with the launcher', () => {
    setViewport(true)
    renderShell()
    expect(screen.queryByRole('complementary', { name: 'Buddy' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open Buddy' })).toBeInTheDocument()
  })
})
