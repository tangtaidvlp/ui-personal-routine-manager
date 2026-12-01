import { expect, test, type Locator, type Page } from '@playwright/test'
import { registerAndOnboard } from './helpers.ts'

/** F018 (specs/.done.F018-undo-action): undo and redo of routine changes on Today and the Default routine page. */

const taskIn = (scope: Locator, name: string) => scope.locator('.ob-board-task').filter({ hasText: name })

async function addTask(page: Page, scope: Locator, name: string, time: string) {
  await scope.getByRole('button', { name: '+ Add task' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. Morning walk').fill(name)
  await dialog.locator('input[type="time"]').fill(time)
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()
  await expect(taskIn(scope, name)).toBeVisible()
}

test('undo and redo my own edits', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')
  const undo = board.getByRole('button', { name: 'Undo', exact: true })
  const redo = board.getByRole('button', { name: 'Redo', exact: true })
  const walk = taskIn(board, 'Undo walk')
  const walkTime = walk.locator('.ob-board-task-time')

  await addTask(page, board, 'Undo walk', '09:00')

  // Move it in the dialog, then undo with the keyboard.
  await walk.click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('input[type="time"]').fill('10:00')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()
  await expect(walkTime).toContainText('10:00')

  await page.keyboard.press('ControlOrMeta+z')
  await expect(walkTime).toContainText('09:00')
  await expect(page.getByText('Undone: Move "Undo walk"')).toBeVisible()

  await redo.click()
  await expect(walkTime).toContainText('10:00')
  await undo.click()
  await expect(walkTime).toContainText('09:00')

  // Delete it from the dialog, then undo.
  await walk.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete Task' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(walk).toHaveCount(0)
  await undo.click()
  await expect(walk).toBeVisible()
  await expect(walkTime).toContainText('09:00')

  // Typing in the Buddy input keeps the browser's own undo: the board stays as it is.
  await page.getByRole('button', { name: 'Open Buddy' }).click()
  const buddyInput = page.getByRole('textbox', { name: 'Message Buddy' })
  await buddyInput.fill('hello')
  await page.keyboard.press('ControlOrMeta+z')
  await expect(walk).toBeVisible()
  await expect(walkTime).toContainText('09:00')

  // History is memory only.
  await page.reload()
  await expect(walk).toBeVisible()
  await expect(undo).toBeDisabled()

  // Default routine page.
  await page.goto('#/default-routine')
  const routine = page.locator('.ob-canvas-card')
  await addTask(page, routine, 'Undo default', '08:00')
  await routine.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(taskIn(routine, 'Undo default')).toHaveCount(0)
  await routine.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect(taskIn(routine, 'Undo default')).toBeVisible()
})

test('undo Clean up', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')

  await addTask(page, board, 'Clean first', '09:00')
  await addTask(page, board, 'Clean second', '11:00')
  await taskIn(board, 'Clean first').getByRole('button', { name: 'Mark as done' }).click()
  await expect(taskIn(board, 'Clean first').getByRole('button', { name: 'Mark as incomplete' })).toBeVisible()

  await board.getByRole('button', { name: 'Clean up' }).click()
  await expect(board.locator('.ob-board-task')).toHaveCount(0)

  await board.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(taskIn(board, 'Clean first')).toBeVisible()
  await expect(taskIn(board, 'Clean second')).toBeVisible()
  await expect(taskIn(board, 'Clean first').getByRole('button', { name: 'Mark as incomplete' })).toBeVisible()
  await expect(taskIn(board, 'Clean second').getByRole('button', { name: 'Mark as done' })).toBeVisible()
  await expect(page.getByText('Undone: Clean up')).toBeVisible()
})

// FR-009: the buttons fit a 320px screen.
test('undo buttons fit a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await registerAndOnboard(page)
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Redo', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
