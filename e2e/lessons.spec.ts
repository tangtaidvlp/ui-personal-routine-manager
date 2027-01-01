import { expect, test } from '@playwright/test'
import { registerAndOnboard } from './helpers.ts'

/** F029: keep self lessons on the Lessons page. */
test('lessons: add, edit, keep after reload and delete', async ({ page }) => {
  await registerAndOnboard(page)

  await page.locator('.app-sidebar').getByRole('link', { name: 'Lessons' }).click()
  await expect(page).toHaveURL(/#\/lessons/)
  const lessons = page.getByRole('region', { name: 'Your lessons' })
  const invitation = lessons.getByRole('button', { name: 'What did you learn about yourself today?' })
  const dialog = page.getByRole('dialog')
  const field = dialog.getByLabel('Lesson', { exact: true })

  await invitation.click()
  await expect(field).toBeFocused()
  await field.fill('  Plan the night before  ')
  await field.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(lessons.getByText('Plan the night before')).toBeVisible()

  // Oldest first, and the hint stays as the last line; the new lesson isn't highlighted.
  await invitation.click()
  await field.fill('Walk after lunch')
  await field.press('Enter')
  await expect(lessons.getByRole('button')).toHaveText([/Plan the night before/, /Walk after lunch/, /What did you learn/, 'Write'])
  await expect(lessons.getByRole('button', { name: /Walk after lunch/ })).not.toBeFocused()
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).boxShadow)).toBe('none')
  await page.reload()
  await expect(lessons.getByRole('button')).toHaveText([/Plan the night before/, /Walk after lunch/, /What did you learn/, 'Write'])

  await lessons.getByRole('button', { name: /Change lesson: .*Plan the night before/ }).click()
  await field.fill('Plan the night before,')
  await field.press('Shift+Enter')
  await field.pressSequentially('then sleep early')
  await expect(field).toHaveValue('Plan the night before,\nthen sleep early')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(lessons.getByText('then sleep early')).toBeVisible()

  await page.reload()
  await expect(lessons.getByText('then sleep early')).toBeVisible()

  await lessons.getByRole('button', { name: /Change lesson: .*Plan the night before/ }).click()
  await dialog.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(invitation).toBeVisible()
  await expect(lessons.getByRole('button', { name: 'Write a lesson' })).toBeFocused()

  await page.setViewportSize({ width: 390, height: 844 })
  await invitation.click()
  await field.fill('On a phone')
  await field.press('Enter')
  await expect(field).toHaveValue('On a phone\n')
})
