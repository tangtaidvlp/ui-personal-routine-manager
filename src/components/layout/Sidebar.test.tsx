// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '../../context/AuthContext.ts'
import Sidebar from './Sidebar.tsx'

const PAGES = ['Today', 'To-do', 'Default routine', 'Personal setting', 'Lessons', 'Analytics']

function renderSidebar(props: Partial<Parameters<typeof Sidebar>[0]> = {}, path = '/today') {
  const onReplayTour = vi.fn()
  render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar
        user={{ id: 'u1', email: 'tom@example.com', name: 'Tommy' }}
        isCollapsed={false}
        onToggleCollapsed={vi.fn()}
        onReplayTour={onReplayTour}
        {...props}
      />
    </MemoryRouter>,
  )
  return { onReplayTour, account: screen.getByRole('button', { name: /^Account:/ }) }
}

describe.each([false, true])('Sidebar (folded: %s)', (isCollapsed) => {
  it('offers every page, the theme switch and the account menu', async () => {
    const { account, onReplayTour } = renderSidebar({ isCollapsed })
    for (const name of PAGES) expect(screen.getByRole('link', { name })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument()

    await userEvent.click(account)
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('href', '/profile')
    await userEvent.click(screen.getByRole('button', { name: 'Replay tour' }))
    expect(onReplayTour).toHaveBeenCalledOnce()
  })

  it('marks the current page for screen readers', () => {
    renderSidebar({ isCollapsed }, '/lessons')
    expect(screen.getByRole('link', { name: 'Lessons' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current')
  })
})

describe('Sidebar account (F006 FR-001, FR-003)', () => {
  it('marks the account and its Profile item on the Profile page', async () => {
    const { account } = renderSidebar({}, '/profile')
    expect(account).toHaveAttribute('aria-current', 'true')
    await userEvent.click(account)
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page')
  })

  it('shows the username, else the email', () => {
    const { account } = renderSidebar({ user: { id: 'u1', email: 'tom@example.com', name: '' } as AuthUser })
    expect(account).toHaveTextContent('tom@example.com')
  })
})
