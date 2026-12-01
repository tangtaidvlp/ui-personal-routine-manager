// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import BoardToolbar from './BoardToolbar.tsx'

vi.mock('../../settings/hooks/useUserSettings.ts', () => ({
  useBoardZoom: () => ({ zoom: 1, zoomIn: vi.fn(), zoomOut: vi.fn(), canZoomIn: true, canZoomOut: true }),
}))

const noop = () => {}

describe('BoardToolbar', () => {
  it('shows Push mode as pressed with the strong style when on', () => {
    render(<BoardToolbar pushMode onTogglePushMode={noop} />)
    const [button] = screen.getAllByRole('button', { name: /Push mode/ })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button.className).toContain('pushOn')
  })

  it('shows Push mode as not pressed when off', () => {
    render(<BoardToolbar pushMode={false} onTogglePushMode={noop} />)
    const [button] = screen.getAllByRole('button', { name: /Push mode/ })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(button.className).not.toContain('pushOn')
  })

  it('disables Reset day when resetDisabled', () => {
    render(<BoardToolbar pushMode={false} onTogglePushMode={noop} onResetDay={noop} resetDisabled />)
    for (const button of screen.getAllByRole('button', { name: 'Reset day' })) expect(button).toBeDisabled()
  })
})
