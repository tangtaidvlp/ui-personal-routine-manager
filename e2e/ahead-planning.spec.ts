import { expect, test } from '@playwright/test'
import { registerAndOnboard, trackAppConfig } from './helpers.ts'

/** F028 (specs/F028-ahead-planning): a future day without a plan is planned from a blank board, up to the limit. */
test('plan a future day, and the limit past aheadPlanDays', async ({ page }) => {
  const config = trackAppConfig(page)
  await registerAndOnboard(page)
  const days = await config.aheadPlanDays()
  const board = page.locator('.dr-canvas-card')
  const planButton = board.getByRole('button', { name: 'Plan this day' })
  const addTask = board.getByRole('button', { name: '+ Add task' })
  const nextDay = page.getByRole('button', { name: 'Next day' })

  // Tomorrow has no plan: blank board with the button, no Add task, in both views.
  await nextDay.click()
  await expect(planButton).toBeVisible()
  await expect(addTask).toHaveCount(0)
  await page.getByRole('button', { name: 'Circle', exact: true }).click()
  await expect(planButton).toBeVisible()
  await page.getByRole('button', { name: 'Timeline', exact: true }).click()

  // Planning creates the day; it is stored, so it is still planned after leaving and coming back.
  await planButton.click()
  await expect(addTask).toBeVisible()
  await expect(planButton).toHaveCount(0)
  await page.getByRole('button', { name: 'Previous day' }).click()
  await nextDay.click()
  await expect(addTask).toBeVisible()

  // The last plannable day still offers the button; the day after shows the limit.
  for (let ahead = 2; ahead <= days; ahead++) await nextDay.click()
  await expect(planButton).toBeVisible()
  await nextDay.click()
  await expect(board.getByText(/You've reached the limit of future days planning/)).toBeVisible()
  await expect(planButton).toHaveCount(0)
})
