import { expect, type Locator, type Page } from '@playwright/test'

/** Shared steps for the F006 headless checks (quickstart.md). */

export type TestUser = { name: string; email: string; password: string }

export function newTestUser(): TestUser {
  const tag = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`
  return { name: `E2E ${tag}`, email: `e2e-${tag}@example.com`, password: 'Passw0rd!e2e' }
}

/** The local test inbox the backend sends to. */
const MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? 'http://localhost:8025'

/** The code in the newest email to `email` with this subject; polls because mail is sent after the response. */
export async function readVerificationCode(page: Page, email: string, subject = 'Verify your email for Milos'): Promise<string> {
  let code = ''
  await expect
    .poll(async () => {
      const search = await page.request.get(`${MAILPIT_URL}/api/v1/search`, { params: { query: `to:"${email}" subject:"${subject}"` } })
      const [newest] = ((await search.json()) as { messages: { ID: string }[] }).messages
      if (!newest) return ''
      const message = await page.request.get(`${MAILPIT_URL}/api/v1/message/${newest.ID}`)
      code = ((await message.json()) as { Text: string }).Text.match(/\b\d{6}\b/)?.[0] ?? ''
      return code
    })
    .toMatch(/^\d{6}$/)
  return code
}

/** On the code step: enters the emailed code, which signs the user in. */
export async function verifyEmail(page: Page, user: TestUser) {
  const form = page.getByRole('form', { name: 'Verify email' })
  await form.getByLabel('6-digit code').fill(await readVerificationCode(page, user.email))
  await form.getByRole('button', { name: 'Verify email', exact: true }).click()
  await expect(page).not.toHaveURL(/#\/auth/)
}

export async function signIn(page: Page, user: TestUser) {
  await page.goto('#/auth')
  const form = page.getByRole('form', { name: 'Sign in' })
  await form.getByLabel('Email').fill(user.email)
  await form.getByLabel('Password', { exact: true }).fill(user.password)
  await form.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).not.toHaveURL(/#\/auth/)
}

/**
 * Registers a fresh user, verifies the email and finishes onboarding; ends on #/today.
 * Buddy's first check-in (F023) opens the panel by itself; it is closed again unless `keepCheckIn` is set.
 */
export async function registerAndOnboard(page: Page, options: { keepCheckIn?: boolean } = {}): Promise<TestUser> {
  const user = newTestUser()
  await signUpAndOnboard(page, user, options)
  return user
}

/** Registers the user; ends on the email code step. */
export async function signUp(page: Page, user: TestUser) {
  await page.goto('#/auth')
  await page.getByRole('button', { name: 'Create an account' }).click()
  const form = page.getByRole('form', { name: 'Sign up' })
  await form.getByLabel('Full name').fill(user.name)
  await form.getByLabel('Email').fill(user.email)
  await form.getByLabel('Password', { exact: true }).fill(user.password)
  await form.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('form', { name: 'Verify email' })).toBeVisible()
}

/** Signs up the given user, verifies the email and finishes onboarding; settles Buddy's first check-in (see above). */
export async function signUpAndOnboard(page: Page, user: TestUser, options: { keepCheckIn?: boolean } = {}): Promise<void> {
  await signUp(page, user)
  await verifyEmail(page, user)
  await expect(page).toHaveURL(/#\/onboarding/)
  const checkIn = page.waitForResponse((response) => response.url().includes('/buddy/check-in'))
  await page.getByRole('button', { name: "Let's go" }).click()
  await expect(page).toHaveURL(/#\/today/)
  const posted = ((await (await checkIn).json()) as { posted?: boolean }).posted === true
  // Wide screens open Buddy by default (F024); a phone only opens it for the check-in. Tests start with it hidden.
  if ((isWide(page) || posted) && !options.keepCheckIn) {
    await page.getByRole('button', { name: /^(Hide|Close) Buddy$/ }).click()
    await expect(page.locator('#buddy-panel')).toBeHidden()
  }
}

/** Sidebar and Buddy face in the page header (wide) or tab bar (phone). */
export const isWide = (page: Page) => (page.viewportSize()?.width ?? 1280) > 760

export const openBuddyButton = (page: Page) => page.getByRole('button', { name: isWide(page) ? 'Need me? Open Buddy' : 'Buddy', exact: true })

/** Profile opens from the account: the account at the sidebar's bottom, or More on a phone. */
export async function openProfile(page: Page) {
  if (isWide(page)) {
    await page.getByRole('link', { name: /^Profile:/ }).click()
  } else {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'More' }).click()
    await page.locator('main a[href$="/profile"]').click()
  }
  await expect(page).toHaveURL(/#\/profile/)
}

export async function signOut(page: Page) {
  // Sign out lives on the Profile page (F010).
  await openProfile(page)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/#\/auth/)
}

/** F024: call before sign-in; the getters then resolve from the app-config response the Today page loads. */
export function trackAppConfig(page: Page) {
  const response = page.waitForResponse((r) => r.url().endsWith('/api/v1/app-config'))
  const config = async () => (await (await response).json()) as { reflectionEnabled: boolean; aheadPlanDays: number }
  return {
    reflectionEnabled: async () => (await config()).reflectionEnabled,
    aheadPlanDays: async () => (await config()).aheadPlanDays,
  }
}

/** "Add a task" lives in the tools row's "More" menu (F033); `scope` holds that row. */
export async function openAddTask(scope: Locator) {
  await scope.getByRole('button', { name: 'More', exact: true }).click()
  await scope.getByRole('button', { name: 'Add a task' }).click()
}

/** Any length in the task dialog, typed under Custom (F035). */
export async function setLength(dialog: Locator, minutes: number) {
  await dialog.getByRole('button', { name: /^Custom length/ }).click()
  const field = dialog.getByRole('textbox', { name: 'Length in minutes' })
  await field.fill(String(minutes))
  await field.press('Enter')
}

/** Sets `HH:MM`: in the system picker on touch devices, else in the floating columns (F046). */
export async function setTime(dialog: Locator, name: 'Start' | 'Starts' | 'Ends', time: string) {
  const systemInput = dialog.locator('input[type="time"]').and(dialog.getByLabel(name))
  if (await systemInput.count()) return systemInput.fill(time)
  const [hour, minute] = time.split(':')
  await dialog.getByRole('button', { name: new RegExp(`^${name} `) }).click()
  const popup = dialog.getByRole('group', { name })
  await popup.getByRole('group', { name: 'Hour' }).getByRole('radio', { name: hour }).click()
  await popup.getByRole('group', { name: 'Minute' }).getByRole('radio', { name: minute }).click()
  await expect(popup).toBeHidden()
}
