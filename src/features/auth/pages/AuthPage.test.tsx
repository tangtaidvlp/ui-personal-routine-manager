// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AuthPage from './AuthPage.tsx'
import { ApiError } from '../../../lib/api.ts'

function renderPage() {
  const props = {
    onSignIn: vi.fn().mockResolvedValue(undefined),
    onSignUp: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@b.co', userName: 'Ann' }),
    onVerifyEmail: vi.fn().mockResolvedValue(undefined),
    onSendCode: vi.fn().mockResolvedValue(undefined),
  }
  render(<AuthPage {...props} />)
  return props
}

const field = (label: string) => screen.getByLabelText(label, { selector: 'input' })
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const codeForm = () => screen.getByRole('form', { name: 'Verify email' })

function signIn(email = 'a@b.co', password = 'pw') {
  type('Email', email)
  type('Password', password)
  click('Sign in')
}

function signUp() {
  click('Create an account')
  type('Email', 'a@b.co')
  type('Password', 'pw')
  click('Create account')
}

describe('AuthPage forms', () => {
  it('switches between sign-in and sign-up with the link', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Good to see you!' })).toBeInTheDocument()
    click('Create an account')
    expect(screen.getByRole('heading', { level: 1, name: 'Create your account' })).toBeInTheDocument()
    expect(field('Full name')).toBeInTheDocument()
    click('Sign in')
    expect(screen.getByRole('heading', { level: 1, name: 'Good to see you!' })).toBeInTheDocument()
  })

  it('hides the password until the eye is pressed', () => {
    renderPage()
    expect(field('Password')).toHaveAttribute('type', 'password')
    click('Show password')
    expect(field('Password')).toHaveAttribute('type', 'text')
    click('Hide password')
    expect(field('Password')).toHaveAttribute('type', 'password')
  })

  it.each([
    ['', 'pw', 'Enter your email address.'],
    ['ann', 'pw', 'Enter your email address.'],
    ['a@b.co', '', 'Enter your password.'],
  ])('sends nothing for email "%s" and password "%s"', (email, password, message) => {
    const props = renderPage()
    signIn(email, password)
    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(props.onSignIn).not.toHaveBeenCalled()

    type('Email', 'b@b.co')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('checks the sign-up fields too', () => {
    const props = renderPage()
    click('Create an account')
    click('Create account')
    expect(screen.getByRole('alert')).toHaveTextContent('Enter your email address.')
    expect(props.onSignUp).not.toHaveBeenCalled()
  })

  it('shows the server message and keeps what was typed', async () => {
    const props = renderPage()
    props.onSignIn.mockRejectedValue(new ApiError(401, 'Invalid credentials'))
    signIn()
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials')
    expect(field('Email')).toHaveValue('a@b.co')
    expect(field('Password')).toHaveValue('pw')
    expect(screen.queryByRole('form', { name: 'Verify email' })).not.toBeInTheDocument()
  })
})

describe('AuthPage email verification', () => {
  it('opens the code step on 403 and forgets the password on the way back', async () => {
    const props = renderPage()
    props.onSignIn.mockRejectedValue(new ApiError(403, 'Email not verified'))
    signIn()
    expect(await screen.findByRole('heading', { level: 1, name: 'Check your email' })).toBeInTheDocument()
    expect(codeForm()).toHaveTextContent('Enter the 6-digit code we sent to a@b.co, or ask for a new one.')
    expect(field('6-digit code')).toHaveFocus()

    click('Back to sign in')
    expect(field('Email')).toHaveValue('a@b.co')
    expect(field('Password')).toHaveValue('')
  })

  it('asks for all the digits before sending', async () => {
    const props = renderPage()
    signUp()
    await screen.findByRole('form', { name: 'Verify email' })
    type('6-digit code', '123')
    click('Verify email')
    expect(screen.getByRole('alert')).toHaveTextContent('Enter all 6 digits.')
    expect(props.onVerifyEmail).not.toHaveBeenCalled()

    type('6-digit code', '1234')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('opens after sign-up, keeps only digits, shows a wrong code and sends a new one', async () => {
    const props = renderPage()
    props.onVerifyEmail.mockRejectedValue(new ApiError(400, 'Wrong or expired code'))
    signUp()
    await screen.findByRole('form', { name: 'Verify email' })
    expect(codeForm()).toHaveTextContent('We sent a 6-digit code to a@b.co')

    const input = field('6-digit code')
    fireEvent.paste(input, { clipboardData: { getData: () => ' 123 456 ' } })
    expect(input).toHaveValue('123456')
    type('6-digit code', '65a4-3 21')
    expect(input).toHaveValue('654321')
    click('Verify email')
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong or expired code')
    expect(props.onVerifyEmail).toHaveBeenCalledWith('a@b.co', 'pw', '654321')

    click('Send a new code')
    expect(await screen.findByText('We sent a new code.')).toBeInTheDocument()
    expect(props.onSendCode).toHaveBeenCalledWith('a@b.co', 'pw')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(input).toHaveValue('')
  })
})
