// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AuthPage from './AuthPage.tsx'
import { ApiError } from '../../../lib/api.ts'

function renderPage() {
  const props = {
    onSignIn: vi.fn().mockResolvedValue(undefined),
    onSignUp: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@b.c', userName: 'Ann' }),
    onVerifyEmail: vi.fn().mockResolvedValue(undefined),
    onSendCode: vi.fn().mockResolvedValue(undefined),
  }
  render(<AuthPage {...props} />)
  return props
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

function signIn() {
  type('Email Address', 'a@b.c')
  type('Password', 'pw')
  click('Sign In')
}

describe('AuthPage email verification', () => {
  it('opens the code step on 403 and forgets the password on the way back', async () => {
    const props = renderPage()
    props.onSignIn.mockRejectedValue(new ApiError(403, 'Email not verified'))
    signIn()
    expect(await screen.findByText('Enter the 6-digit code we sent to a@b.c, or ask for a new one.')).toBeInTheDocument()
    expect(screen.getByLabelText('6-digit code')).toHaveFocus()

    click('Back to sign in')
    expect(screen.getByLabelText('Email Address')).toHaveValue('a@b.c')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('stays on sign-in for wrong credentials', async () => {
    const props = renderPage()
    props.onSignIn.mockRejectedValue(new ApiError(401, 'Invalid credentials'))
    signIn()
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials')
    expect(screen.queryByRole('form', { name: 'Verify email' })).not.toBeInTheDocument()
  })

  it('opens after sign-up, keeps only digits, shows a wrong code and sends a new one', async () => {
    const props = renderPage()
    props.onVerifyEmail.mockRejectedValue(new ApiError(400, 'Wrong or expired code'))
    click('Sign up')
    type('Email Address', 'a@b.c')
    type('Create Password', 'pw')
    click('Create Account')
    expect(await screen.findByText('We sent a 6-digit code to a@b.c.')).toBeInTheDocument()

    const input = screen.getByLabelText('6-digit code')
    fireEvent.paste(input, { clipboardData: { getData: () => ' 123 456 ' } })
    expect(input).toHaveValue('123456')
    type('6-digit code', '65a4-3 21')
    expect(input).toHaveValue('654321')
    click('Verify')
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong or expired code')
    expect(props.onVerifyEmail).toHaveBeenCalledWith('a@b.c', 'pw', '654321')

    click('Send a new code')
    expect(await screen.findByText('We sent a new code to a@b.c.')).toBeInTheDocument()
    expect(props.onSendCode).toHaveBeenCalledWith('a@b.c', 'pw')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(input).toHaveValue('')
  })
})
