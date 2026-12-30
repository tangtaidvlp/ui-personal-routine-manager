// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import MorePage from './MorePage.tsx'

function renderMore(isMobile: boolean, onReplayTour = vi.fn()) {
  const context = { user: { id: 'u1', name: 'Tommy' }, isMobile, isBuddyOpen: false, onReplayTour }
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
  return { onReplayTour }
}

describe('MorePage', () => {
  it('offers the account, the pages that are not tabs, the theme and the tour', async () => {
    const { onReplayTour } = renderMore(true)
    expect(screen.getByRole('link', { name: /Tommy/ })).toHaveAttribute('href', '/profile')
    const pages = screen.getByRole('navigation', { name: 'More pages' })
    expect([...pages.querySelectorAll('a')].map((link) => link.textContent)).toEqual(['Default routine', 'Personal setting', 'Analytics'])
    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Replay tour' }))
    expect(onReplayTour).toHaveBeenCalledOnce()
  })

  it('shows Today on a wide screen', () => {
    renderMore(false)
    expect(screen.getByText('Board')).toBeInTheDocument()
  })
})
