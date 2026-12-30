import { expect, type Locator, type Page } from '@playwright/test'

/** Shared steps for the F006 headless checks (quickstart.md). */

export type TestUser = { name: string; email: string; password: string }

export function newTestUser(): TestUser {
  const tag = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`
  return { name: `E2E ${tag}`, email: `e2e-${tag}@example.com`, password: 'Passw0rd!e2e' }
}

/** Closes the intro slides / guided tour if they are showing. */
export async function dismissWalkthrough(page: Page) {
  for (const name of ['Skip', 'Got it']) {
    const button = page.getByRole('button', { name, exact: true })
    if (await button.isVisible().catch(() => false)) {
      await button.click()
    }
  }
}

export async function signIn(page: Page, user: TestUser) {
  await page.goto('#/auth')
  const form = page.getByRole('form', { name: 'Sign in' })
  await form.getByLabel('Email Address').fill(user.email)
  await form.getByLabel('Password').fill(user.password)
  await form.getByRole('button', { name: 'Sign In', exact: true }).click()
  await expect(page).not.toHaveURL(/#\/auth/)
}

/**
 * Registers a fresh user, signs in and finishes onboarding; ends on #/today.
 * Buddy's first check-in (F023) opens the panel by itself; it is closed again unless `keepCheckIn` is set.
 */
export async function registerAndOnboard(page: Page, options: { keepCheckIn?: boolean } = {}): Promise<TestUser> {
  const user = newTestUser()
  await signUpAndOnboard(page, user, options)
  return user
}

/** Registers the user; the page then goes back to the sign-in form by itself. */
export async function signUp(page: Page, user: TestUser) {
  await page.goto('#/auth')
  await page.getByRole('group', { name: 'Account' }).getByRole('button', { name: 'Sign up' }).click()
  const form = page.getByRole('form', { name: 'Sign up' })
  await form.getByLabel('Full Name').fill(user.name)
  await form.getByLabel('Email Address').fill(user.email)
  await form.getByLabel('Create Password').fill(user.password)
  await form.getByRole('button', { name: 'Create Account' }).click()
  await expect(page.getByText(/registered successfully/i)).toBeVisible()
}

/** Signs up the given user, signs in and finishes onboarding; settles Buddy's first check-in (see above). */
export async function signUpAndOnboard(page: Page, user: TestUser, options: { keepCheckIn?: boolean } = {}): Promise<void> {
  await signUp(page, user)
  await signIn(page, user)
  await expect(page).toHaveURL(/#\/onboarding/)
  await dismissWalkthrough(page)
  const checkIn = page.waitForResponse((response) => response.url().includes('/buddy/check-in'))
  await page.getByRole('button', { name: 'Ready to roll' }).click()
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

export const openBuddyButton = (page: Page) => page.getByRole('button', { name: isWide(page) ? 'Open Buddy' : 'Buddy', exact: true })

/** Profile opens from the account: the sidebar's account menu, or More on a phone. */
export async function openProfile(page: Page) {
  if (isWide(page)) {
    await page.getByRole('button', { name: 'Account' }).click()
    await page.getByRole('link', { name: 'Profile' }).click()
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
