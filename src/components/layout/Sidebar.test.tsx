// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '../../context/AuthContext.ts'
import Sidebar from './Sidebar.tsx'

const PAGES = ['Today', 'To-do list', 'Default routine', 'Personal setting', 'Lessons', 'Analytics']

function renderSidebar(props: Partial<Parameters<typeof Sidebar>[0]> = {}, path = '/today') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar
        user={{ id: 'u1', email: 'tom@example.com', name: 'Tommy' }}
        isCollapsed={false}
        onToggleCollapsed={vi.fn()}
        {...props}
      />
    </MemoryRouter>,
  )
  return { account: screen.getByRole('link', { name: /^Profile:/ }) }
}

describe.each([false, true])('Sidebar (folded: %s)', (isCollapsed) => {
  it('offers every page, the theme switch and the account, which opens Profile', () => {
    const { account } = renderSidebar({ isCollapsed })
    for (const name of PAGES) expect(screen.getByRole('link', { name })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument()
    expect(account).toHaveAttribute('href', '/profile')
  })

  it('marks the current page for screen readers', () => {
    renderSidebar({ isCollapsed }, '/lessons')
    expect(screen.getByRole('link', { name: 'Lessons' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current')
  })
})

describe('Sidebar account (F006 FR-001, FR-003)', () => {
  it('marks the account on the Profile page', () => {
    const { account } = renderSidebar({}, '/profile')
    expect(account).toHaveAttribute('aria-current', 'page')
  })

  it('shows the username, else the email', () => {
    const { account } = renderSidebar({ user: { id: 'u1', email: 'tom@example.com', name: '' } as AuthUser })
    expect(account).toHaveTextContent('tom@example.com')
  })
})
