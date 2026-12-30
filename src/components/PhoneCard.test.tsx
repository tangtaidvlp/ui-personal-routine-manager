// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import PhoneCard from './PhoneCard.tsx'

function Harness() {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>Open</button>
      <PhoneCard isOpen={isOpen} onClose={() => setIsOpen(false)} label="Options">
        <button type="button">Inside</button>
      </PhoneCard>
    </>
  )
}

const card = () => screen.queryByRole('dialog', { name: 'Options' })

async function openCard() {
  render(<Harness />)
  await userEvent.click(screen.getByRole('button', { name: 'Open' }))
  return card() as HTMLElement
}

describe('PhoneCard', () => {
  it('stays open on a tap inside, closes on the dark layer and returns focus', async () => {
    const dialog = await openCard()
    await userEvent.click(screen.getByRole('button', { name: 'Inside' }))
    expect(card()).toBeInTheDocument()
    await userEvent.click(dialog)
    expect(card()).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus()
  })

  it('closes on Escape (the dialog\'s cancel event)', async () => {
    const dialog = await openCard()
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(card()).not.toBeInTheDocument()
  })
})
