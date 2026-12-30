import { expect, test } from '@playwright/test'
import { dismissWalkthrough, registerAndOnboard, signIn } from './helpers.ts'

/** F006 US1: settings stay as the user left them (quickstart scenarios 1–3). */
test('theme and shared board zoom survive a reload and follow the user to another device', async ({ page, browser }) => {
  // Wide enough that the tools row shows zoom inline, not in "More".
  await page.setViewportSize({ width: 1600, height: 900 })
  const user = await registerAndOnboard(page)
  const sidebar = page.locator('.app-sidebar')
  const zoomLabel = page.getByRole('group', { name: 'Timeline controls' }).getByText(/^\d+%$/)

  // 1. Theme kept on reload
  await sidebar.getByRole('radio', { name: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(sidebar.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true')

  // 2. Shared zoom kept on reload, and used by every board
  await expect(zoomLabel).toHaveText('100%')
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect(zoomLabel).toHaveText('150%')
  await page.waitForTimeout(800) // let the debounced save go out
  await page.reload()
  await expect(zoomLabel).toHaveText('150%')
  await page.goto('#/default-routine')
  await dismissWalkthrough(page)
  await expect(zoomLabel.first()).toHaveText('150%')

  // 3. A second device (fresh browser context, empty storage) gets the same settings
  const device = await browser.newContext()
  const other = await device.newPage()
  await signIn(other, user)
  await expect(other).toHaveURL(/#\/today/)
  await expect(other.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(other.getByRole('group', { name: 'Timeline controls' }).getByText(/^\d+%$/)).toHaveText('150%')
  await device.close()
})

/** F021 US4: the "What Buddy noticed" switch in Profile is kept on the account. */
test('show "What Buddy noticed" setting hides the section and follows the user', async ({ page, browser }) => {
  const user = await registerAndOnboard(page)
  const section = page.getByRole('region', { name: 'What Buddy noticed' })
  const toggle = page.getByRole('switch', { name: 'Show "What Buddy noticed"' })

  await page.goto('#/analytics')
  await expect(section).toBeVisible()

  await page.goto('#/profile')
  await expect(toggle).toBeChecked()
  await toggle.uncheck()
  await expect(toggle).not.toBeChecked()
  await page.goto('#/analytics')
  await expect(page.getByRole('heading', { name: 'Analytics', level: 1 })).toBeVisible()
  await expect(section).toHaveCount(0)

  // A new browser context signed in as the same user: still off.
  const device = await browser.newContext()
  const other = await device.newPage()
  await signIn(other, user)
  await other.goto('#/analytics')
  await expect(other.getByRole('heading', { name: 'Analytics', level: 1 })).toBeVisible()
  await expect(other.getByRole('region', { name: 'What Buddy noticed' })).toHaveCount(0)
  await device.close()

  // Turn it back on.
  await page.goto('#/profile')
  await toggle.check()
  await expect(toggle).toBeChecked()
  await page.goto('#/analytics')
  await expect(section).toBeVisible()
})

/** F023 US3: the "Morning check-in" switch in Profile is on by default and kept on the account. */
test('morning check-in setting is on by default and stays off after a reload', async ({ page }) => {
  await registerAndOnboard(page)
  await page.goto('#/profile')
  const toggle = page.getByRole('switch', { name: 'Morning check-in' })
  await expect(toggle).toBeChecked()
  await toggle.uncheck()
  await expect(toggle).not.toBeChecked()
  await page.reload()
  await expect(toggle).not.toBeChecked()
})
