// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import FormDialog from './FormDialog.tsx'

function Harness({ isBusy = false, onSubmit }: { isBusy?: boolean; onSubmit?: () => void }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>Open</button>
      <FormDialog isOpen={isOpen} onClose={() => setIsOpen(false)} title="Edit thing" isBusy={isBusy} onSubmit={onSubmit} footer={<button type="submit">Save</button>}>
        <input aria-label="Name" data-autofocus />
      </FormDialog>
    </>
  )
}

async function open(props?: Parameters<typeof Harness>[0]) {
  render(<Harness {...props} />)
  await userEvent.click(screen.getByRole('button', { name: 'Open' }))
  return screen.getByRole('dialog', { name: 'Edit thing' })
}

const isOpen = () => screen.queryByRole('dialog') !== null

afterEach(() => vi.unstubAllGlobals())

describe('FormDialog', () => {
  it('focuses the marked field, submits on Enter, and Escape gives the focus back', async () => {
    const onSubmit = vi.fn()
    await open({ onSubmit })
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(onSubmit).toHaveBeenCalledOnce()
    await userEvent.keyboard('{Escape}')
    expect(isOpen()).toBe(false)
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus()
  })

  it('closes on the dark layer on a computer', async () => {
    await userEvent.click(await open())
    expect(isOpen()).toBe(false)
  })

  it('on a phone the first tap outside only leaves the field', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const dialog = await open()
    await userEvent.click(dialog)
    expect(isOpen()).toBe(true)
    expect(screen.getByRole('textbox', { name: 'Name' })).not.toHaveFocus()
    await userEvent.click(dialog)
    expect(isOpen()).toBe(false)
  })

  it('stays open when a text selection is dragged out of it', async () => {
    const dialog = await open()
    fireEvent.pointerDown(screen.getByRole('textbox', { name: 'Name' }))
    fireEvent.click(dialog)
    expect(isOpen()).toBe(true)
  })

  it('cannot be closed while busy', async () => {
    const dialog = await open({ isBusy: true })
    await userEvent.keyboard('{Escape}')
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled()
    expect(isOpen()).toBe(true)
  })
})
