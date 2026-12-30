// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import MenuButton from './MenuButton.tsx'

function renderMenu(onPick = vi.fn()) {
  render(
    <>
      <MenuButton label="Account" content="Tom">
        <button type="button" onClick={onPick}>Replay tour</button>
      </MenuButton>
      <p>outside</p>
    </>,
  )
  return { onPick, trigger: screen.getByRole('button', { name: 'Account' }) }
}

const item = () => screen.queryByRole('button', { name: 'Replay tour' })

describe('MenuButton', () => {
  it('opens and closes from its button', async () => {
    const { trigger } = renderMenu()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(item()).not.toBeInTheDocument()
    await userEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(item()).toBeInTheDocument()
    await userEvent.click(trigger)
    expect(item()).not.toBeInTheDocument()
  })

  it('closes on Escape and returns focus to the button', async () => {
    const { trigger } = renderMenu()
    await userEvent.click(trigger)
    await userEvent.tab()
    await userEvent.keyboard('{Escape}')
    expect(item()).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('closes on a click outside', async () => {
    const { trigger } = renderMenu()
    await userEvent.click(trigger)
    await userEvent.click(screen.getByText('outside'))
    expect(item()).not.toBeInTheDocument()
  })

  it('runs the picked item and closes', async () => {
    const { trigger, onPick } = renderMenu()
    await userEvent.click(trigger)
    await userEvent.click(screen.getByRole('button', { name: 'Replay tour' }))
    expect(onPick).toHaveBeenCalledOnce()
    expect(item()).not.toBeInTheDocument()
  })

  it('closes on Escape after a click that did not focus the button (Safari)', () => {
    render(
      <MenuButton label="More" content="…">
        <button type="button">Reset day</button>
      </MenuButton>,
    )
    // fireEvent, like Safari, clicks without moving the focus.
    fireEvent.click(screen.getByRole('button', { name: 'More' }))
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('button', { name: 'Reset day' })).not.toBeInTheDocument()
  })
})
