// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BoardToolbar from './BoardToolbar.tsx'

vi.mock('../../settings/hooks/useUserSettings.ts', () => ({
  useBoardZoom: () => ({ zoom: 1, zoomIn: vi.fn(), zoomOut: vi.fn(), canZoomIn: true, canZoomOut: true }),
}))
const screenSize = vi.hoisted(() => ({ isPhone: false }))
vi.mock('../../../hooks/useMediaQuery.ts', () => ({ useMediaQuery: () => screenSize.isPhone }))

const noop = () => {}
const history = { canUndo: true, canRedo: false, undoLabel: null, redoLabel: null, busy: false, blocked: false, undo: vi.fn(), redo: vi.fn() }

afterEach(() => {
  screenSize.isPhone = false
})

describe('BoardToolbar', () => {
  it.each([true, false])('says whether Push mode is on: %s', (pushMode) => {
    render(<BoardToolbar pushMode={pushMode} onTogglePushMode={noop} />)
    expect(screen.getByRole('button', { name: 'Push mode' })).toHaveAttribute('aria-pressed', String(pushMode))
  })

  it('offers Add a task and Reset day in "More", greyed out when disabled', async () => {
    const onAddTask = vi.fn()
    render(<BoardToolbar pushMode={false} onTogglePushMode={noop} onAddTask={onAddTask} onResetDay={noop} resetDisabled />)
    await userEvent.click(screen.getByRole('button', { name: 'More' }))
    expect(screen.getByRole('button', { name: 'Reset day' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Add a task' }))
    expect(onAddTask).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: 'Add a task' })).toBeNull()
    expect(screen.getByRole('button', { name: 'More' })).toHaveFocus()
  })

  it('on a phone, keeps undo, redo and zoom in a card; zooming leaves it open', async () => {
    screenSize.isPhone = true
    render(<BoardToolbar pushMode={false} onTogglePushMode={noop} history={history} />)
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'More' }))
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByRole('dialog', { name: 'More for this day' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(history.undo).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('has no zoom in the Circle view', async () => {
    render(<BoardToolbar pushMode={false} onTogglePushMode={noop} showZoom={false} onAddTask={noop} />)
    await userEvent.click(screen.getByRole('button', { name: 'More' }))
    expect(screen.queryByRole('button', { name: 'Zoom in' })).toBeNull()
  })
})
