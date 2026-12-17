import { expect, test } from '@playwright/test'
import { registerAndOnboard } from './helpers.ts'

/** F029: keep self lessons on the Lessons page. */
test('lessons: add, edit, keep after reload and delete', async ({ page }) => {
  await registerAndOnboard(page)

  await page.locator('.app-sidebar').getByRole('link', { name: 'Lessons' }).click()
  await expect(page).toHaveURL(/#\/lessons/)
  const lessons = page.getByRole('region', { name: 'Your lessons' })
  await expect(lessons.getByText("You haven't added any lessons yet.")).toBeVisible()

  await lessons.getByRole('button', { name: 'Add lesson' }).click()
  await lessons.getByLabel('Lesson', { exact: true }).fill('  Plan the night before  ')
  await lessons.getByRole('button', { name: 'Save' }).click()
  await expect(lessons.getByText('Plan the night before')).toBeVisible()
  await expect(lessons.getByText('1 / 100')).toBeVisible()

  await lessons.getByRole('button', { name: 'Edit lesson: Plan the night before' }).click()
  await lessons.getByLabel('Lesson', { exact: true }).fill('Plan the night before, then sleep early')
  await lessons.getByRole('button', { name: 'Save' }).click()
  await expect(lessons.getByText('Plan the night before, then sleep early')).toBeVisible()

  await page.reload()
  await expect(lessons.getByText('Plan the night before, then sleep early')).toBeVisible()

  await lessons.getByRole('button', { name: /Delete lesson: Plan the night before/ }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(lessons.getByText("You haven't added any lessons yet.")).toBeVisible()
})
