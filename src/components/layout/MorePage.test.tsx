// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import MorePage from './MorePage.tsx'

function renderMore(isMobile: boolean) {
  const context = { user: { id: 'u1', name: 'Tommy' }, isMobile, isBuddyOpen: false }
  render(
    <MemoryRouter initialEntries={['/more']}>
      <Routes>
        <Route element={<Outlet context={context} />}>
          <Route path="/more" element={<MorePage />} />
          <Route path="/today" element={<p>Board</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('MorePage', () => {
  it('offers the account, the pages that are not tabs and the theme', () => {
    renderMore(true)
    expect(screen.getByRole('link', { name: /Tommy/ })).toHaveAttribute('href', '/profile')
    const pages = screen.getByRole('navigation', { name: 'More pages' })
    expect([...pages.querySelectorAll('a')].map((link) => link.textContent)).toEqual(['Default routine', 'Personal setting', 'Analytics'])
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument()
  })

  it('shows Today on a wide screen', () => {
    renderMore(false)
    expect(screen.getByText('Board')).toBeInTheDocument()
  })
})
