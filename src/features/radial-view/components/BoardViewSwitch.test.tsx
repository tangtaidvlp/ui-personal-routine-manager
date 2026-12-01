// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BoardViewSwitch from './BoardViewSwitch.tsx'

describe('BoardViewSwitch', () => {
  it('names each button, shows an icon, and keeps aria-pressed', async () => {
    const onChange = vi.fn()
    render(<BoardViewSwitch value="vertical" onChange={onChange} />)
    const timeline = screen.getByRole('button', { name: 'Timeline' })
    const circle = screen.getByRole('button', { name: 'Circle' })
    expect(timeline).toHaveAttribute('aria-pressed', 'true')
    expect(circle).toHaveAttribute('aria-pressed', 'false')
    expect(timeline).toHaveAttribute('title', 'Timeline')
    expect(timeline.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    expect(circle.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    await userEvent.click(circle)
    expect(onChange).toHaveBeenCalledWith('radial')
  })
})
