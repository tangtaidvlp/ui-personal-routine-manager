import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { dismissWalkthrough, newTestUser, registerAndOnboard, signIn, signOut } from './helpers.ts'

/**
 * F022 (specs/F022-unified-buddy-chat): one Buddy panel in the shell, one conversation across pages,
 * a page refresh after Buddy changes data, and an automated WCAG 2.2 AA check (SC-005).
 * Needs the backend with the mock AI (`SPRING_AI_ACTIVE=false`): it echoes the message and
 * understands `add <name> at HH:mm` on Today.
 */

const openBuddy = (page: Page) => page.getByRole('button', { name: 'Open Buddy' })
const closeBuddy = (page: Page) => page.getByRole('button', { name: 'Close Buddy' })
const messageBox = (page: Page) => page.getByRole('textbox', { name: 'Message Buddy' })
const sidebarLink = (page: Page, name: string) => page.locator('.app-sidebar').getByRole('link', { name })

async function send(page: Page, text: string) {
  await messageBox(page).fill(text)
  await page.getByRole('button', { name: 'Send message' }).click()
}

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

test('one conversation follows the user across pages; the panel keeps its state', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await registerAndOnboard(page)

  // Closed after load; opening moves focus to the message box.
  await expect(page.locator('#buddy-panel')).toBeHidden()
  await openBuddy(page).click()
  await expect(messageBox(page)).toBeFocused()

  await send(page, 'hello')
  await expect(page.getByRole('log', { name: 'Buddy conversation' }).getByText(/Mock Buddy .*hello/)).toBeVisible()
  await messageBox(page).fill('unsent text')

  // Another page: the panel stays open with the same messages and the unsent text.
  await sidebarLink(page, 'Personal Target').click()
  await expect(page).toHaveURL(/#\/personal-target/)
  await expect(page.locator('#buddy-panel')).toBeVisible()
  await expect(page.getByRole('log').getByText('hello', { exact: true })).toBeVisible()
  await expect(page.getByRole('log').getByText(/Mock Buddy .*hello/)).toBeVisible()
  await expect(messageBox(page)).toHaveValue('unsent text')

  // The per-page chats are gone (SC-004).
  await expect(page.getByRole('button', { name: /Chat with Routine Buddy|Show Buddy chat|Hide Buddy chat/ })).toHaveCount(0)

  // Close returns focus to the launcher; reload starts closed and loads the stored messages on open.
  await closeBuddy(page).click()
  await expect(openBuddy(page)).toBeFocused()
  await page.reload()
  await expect(page.locator('#buddy-panel')).toBeHidden()
  await openBuddy(page).click()
  await expect(page.getByRole('log').getByText(/Mock Buddy .*hello/)).toBeVisible()

  // Sign out with the panel open; a new user sees a closed panel and none of these messages.
  await signOut(page)
  const other = newTestUser()
  await page.goto('#/auth')
  await page.locator('.auth-toggle').getByRole('button', { name: 'SIGN UP' }).click()
  const form = page.locator('.signup-section')
  await form.getByPlaceholder('Full Name').fill(other.name)
  await form.getByPlaceholder('Email Address').fill(other.email)
  await form.getByPlaceholder('Create Password').fill(other.password)
  await form.getByRole('button', { name: 'Create Account' }).click()
  await expect(page.getByText(/registered successfully/i)).toBeVisible()
  await signIn(page, other)
  await dismissWalkthrough(page)
  await page.getByRole('button', { name: 'Ready to roll' }).click()
  await expect(page).toHaveURL(/#\/today/)
  await expect(page.locator('#buddy-panel')).toBeHidden()
  await openBuddy(page).click()
  await expect(messageBox(page)).toBeFocused()
  await expect(page.getByText(/Mock Buddy .*hello/)).toHaveCount(0)
})

test('a Buddy change shows on the board without a reload and undoes in one step', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await registerAndOnboard(page)
  await openBuddy(page).click()

  await send(page, 'add Yoga at 18:00')
  await expect(page.locator('.dr-canvas-card .ob-board-task').filter({ hasText: 'Yoga' })).toBeVisible({ timeout: 2000 + 3000 })

  await page.getByRole('button', { name: 'Undo' }).first().click()
  await expect(page.locator('.dr-canvas-card .ob-board-task').filter({ hasText: 'Yoga' })).toHaveCount(0)
})

for (const scheme of ['light', 'dark'] as const) {
  for (const width of [1440, 320]) {
    test(`axe: open panel has no WCAG 2.2 AA violations (${width}px, ${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.setViewportSize({ width, height: 900 })
      await registerAndOnboard(page)
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
      await openBuddy(page).click()
      await send(page, 'hello')
      await expect(page.getByRole('log').getByText(/Mock Buddy .*hello/)).toBeVisible()

      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).include('#buddy-panel').analyze()
      expect(results.violations).toEqual([])
    })
  }
}
