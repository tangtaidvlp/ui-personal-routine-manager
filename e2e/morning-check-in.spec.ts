import { expect, test, type Page } from '@playwright/test'
import { registerAndOnboard } from './helpers.ts'

/**
 * F023 (specs/F023-morning-check-in): Buddy opens the panel with a check-in on the first view of the day.
 * Needs the backend with the mock AI (`SPRING_AI_ACTIVE=false`): the check-in is the template text and
 * a chat message is echoed back.
 */

const messageBox = (page: Page) => page.getByRole('textbox', { name: 'Message Buddy' })
const log = (page: Page) => page.getByRole('log', { name: 'Buddy conversation' })

test('a new user is welcomed by Buddy once; a reload does not repeat it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await registerAndOnboard(page, { keepCheckIn: true })

  await expect(page.locator('#buddy-panel')).toBeVisible({ timeout: 5000 })
  await expect(log(page).getByText('Buddy:', { exact: true })).toHaveCount(2) // greeting + check-in
  await expect(messageBox(page)).not.toBeFocused()

  await messageBox(page).fill('hello')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(log(page).getByText(/Mock Buddy .*hello/)).toBeVisible()

  await page.reload()
  // Open by default on a wide screen.
  await expect(page.locator('#buddy-panel')).toBeVisible()
  await expect(log(page).getByText(/Mock Buddy .*hello/)).toBeVisible()
  // greeting + check-in + the reply: still one check-in
  await expect(log(page).getByText('Buddy:', { exact: true })).toHaveCount(3)
})

test('on a phone Buddy opens its card with focus on Close Buddy', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await registerAndOnboard(page, { keepCheckIn: true })

  await expect(page.getByRole('dialog', { name: 'Buddy' })).toBeVisible({ timeout: 5000 })
  await expect(page.getByRole('button', { name: 'Close Buddy' })).toBeFocused()
})
