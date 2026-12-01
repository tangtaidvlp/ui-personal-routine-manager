// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BoardNotice from './BoardNotice.tsx'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('BoardNotice autoHideMs', () => {
  it('hides after autoHideMs when untouched', () => {
    const onDismiss = vi.fn()
    render(<BoardNotice tone="info" variant="strong" autoHideMs={5000} message="Hi" onDismiss={onDismiss} />)
    tick(4999)
    expect(onDismiss).not.toHaveBeenCalled()
    tick(1)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('waits while hovered, then restarts the timer', () => {
    const onDismiss = vi.fn()
    render(<BoardNotice tone="info" variant="strong" autoHideMs={5000} message="Hi" onDismiss={onDismiss} />)
    const notice = screen.getByText('Hi').parentElement as HTMLElement
    fireEvent.mouseEnter(notice)
    tick(20000)
    expect(onDismiss).not.toHaveBeenCalled()
    fireEvent.mouseLeave(notice)
    tick(4999)
    expect(onDismiss).not.toHaveBeenCalled()
    tick(1)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('waits while focus is inside, then restarts the timer', () => {
    const onDismiss = vi.fn()
    render(<BoardNotice tone="info" variant="strong" autoHideMs={5000} message="Hi" onDismiss={onDismiss} />)
    const close = screen.getByRole('button', { name: 'Dismiss' })
    fireEvent.focus(close)
    tick(20000)
    expect(onDismiss).not.toHaveBeenCalled()
    fireEvent.blur(close)
    tick(5000)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('the close button still dismisses', () => {
    const onDismiss = vi.fn()
    render(<BoardNotice tone="info" variant="strong" autoHideMs={5000} message="Hi" onDismiss={onDismiss} />)
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('a notice without autoHideMs keeps its fixed 5 s timer, even while hovered', () => {
    const onDismiss = vi.fn()
    render(<BoardNotice tone="info" message="Hi" onDismiss={onDismiss} />)
    fireEvent.mouseEnter(screen.getByText('Hi').parentElement as HTMLElement)
    tick(5000)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
