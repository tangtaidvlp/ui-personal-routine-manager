import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { newTestUser, readVerificationCode, signIn, signUp, verifyEmail } from './helpers.ts'

/** F047: a forgotten password is replaced with an emailed code; every step passes WCAG 2.2 AA and fits 320px. */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function expectAccessible(page: Page) {
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'))
  expect((await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()).violations).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

for (const { width, scheme } of [
  { width: 1440, scheme: 'light' },
  { width: 320, scheme: 'dark' },
] as const) {
  test(`a forgotten password is reset (${width}px, ${scheme})`, async ({ page, browser }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 844 })
    const user = newTestUser()
    const signedInDevice = await browser.newPage()
    await signUp(signedInDevice, user)
    await verifyEmail(signedInDevice, user)

    await page.goto('#/auth')
    await page.getByRole('button', { name: 'Forgot your password?' }).click()
    const emailForm = page.getByRole('form', { name: 'Forgot password' })
    await expectAccessible(page)
    await emailForm.getByLabel('Email').fill(user.email)
    await emailForm.getByRole('button', { name: 'Send code' }).click()

    const codeForm = page.getByRole('form', { name: 'Verify code' })
    await expect(codeForm).toContainText(`If ${user.email} has an account`)
    await expectAccessible(page)
    await codeForm.getByLabel('6-digit code').fill(await readVerificationCode(page, user.email, 'Reset your Milos password'))
    await codeForm.getByRole('button', { name: 'Verify code' }).click()

    const passwordForm = page.getByRole('form', { name: 'New password' })
    const newPassword = passwordForm.getByLabel('New password', { exact: true })
    const confirmation = passwordForm.getByLabel('Confirm password', { exact: true })
    await newPassword.fill('short')
    await confirmation.fill('short')
    await passwordForm.getByRole('button', { name: 'Change password' }).click()
    await expect(passwordForm.getByRole('alert')).toContainText('at least 8 characters')
    await expectAccessible(page)
    await newPassword.fill('N3w-passw0rd!')
    await confirmation.fill('N3w-passw0rd!')
    await passwordForm.getByRole('button', { name: 'Change password' }).click()

    await expect(page.getByText('Your password was changed.')).toBeVisible()
    await expect(page.getByRole('form', { name: 'Sign in' }).getByLabel('Email')).toHaveValue(user.email)
    await expectAccessible(page)
    await signIn(page, { ...user, password: 'N3w-passw0rd!' })

    await signedInDevice.reload()
    await expect(signedInDevice).toHaveURL(/#\/auth/)
  })
}

test('an unknown email gets the same code step', async ({ page }) => {
  await page.goto('#/auth')
  await page.getByRole('button', { name: 'Forgot your password?' }).click()
  const form = page.getByRole('form', { name: 'Forgot password' })
  const { email } = newTestUser()
  await form.getByLabel('Email').fill(email)
  await form.getByRole('button', { name: 'Send code' }).click()

  const codeForm = page.getByRole('form', { name: 'Verify code' })
  await expect(codeForm).toContainText(`If ${email} has an account`)
  await codeForm.getByLabel('6-digit code').fill('123456')
  await codeForm.getByRole('button', { name: 'Verify code' }).click()
  await expect(codeForm.getByRole('alert')).toContainText('wrong or has expired')
})
