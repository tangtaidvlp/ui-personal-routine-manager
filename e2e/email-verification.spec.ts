import { expect, test, type Page } from '@playwright/test'
import { newTestUser, readVerificationCode, signUp, verifyEmail } from './helpers.ts'

/** F043: a new account gets in only with the emailed code. */

const codeForm = (page: Page) => page.getByRole('form', { name: 'Verify email' })

test('a wrong code shows a message and stays on the step', async ({ page }) => {
  const user = newTestUser()
  await signUp(page, user)
  const code = await readVerificationCode(page, user.email)

  await codeForm(page).getByLabel('6-digit code').fill(code === '000000' ? '111111' : '000000')
  await codeForm(page).getByRole('button', { name: 'Verify email', exact: true }).click()

  await expect(codeForm(page).getByRole('alert')).toBeVisible()
  await expect(codeForm(page)).toBeVisible()
  await expect(page).toHaveURL(/#\/auth/)

  // The wrong code can be selected and typed over.
  const field = codeForm(page).getByLabel('6-digit code')
  await field.press('ControlOrMeta+a')
  await field.pressSequentially('246')
  await expect(field).toHaveValue('246')
})

test('an unverified sign-in opens the code step, where the first code still works', async ({ page }) => {
  const user = newTestUser()
  await signUp(page, user)
  await page.reload()

  const form = page.getByRole('form', { name: 'Sign in' })
  await form.getByLabel('Email').fill(user.email)
  await form.getByLabel('Password', { exact: true }).fill(user.password)
  await form.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(codeForm(page)).toContainText(`Enter the 6-digit code we sent to ${user.email}`)

  await verifyEmail(page, user)
  await expect(page).toHaveURL(/#\/onboarding/)
})

test('a new code can be asked for a minute after sign-up', async ({ page }) => {
  await page.clock.install()
  await signUp(page, newTestUser())
  await expect(codeForm(page).getByRole('button', { name: /^Send a new code \(\d+s\)$/ })).toBeDisabled()
  await page.clock.fastForward('01:01')
  await expect(codeForm(page).getByRole('button', { name: 'Send a new code', exact: true })).toBeEnabled()
})
