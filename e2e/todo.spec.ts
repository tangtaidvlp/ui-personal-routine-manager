import { expect, test } from '@playwright/test'
import { registerAndOnboard } from './helpers.ts'

/** F030: keep to-dos, put them on the timeline, and keep both sides in step. */
test('to-do: add, drag to the timeline, tick, untick, undo, schedule by dialog', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const sidebar = page.locator('.app-sidebar')
  const list = page.getByRole('region', { name: 'Your to-dos' })
  const board = page.locator('.dr-canvas-card')
  const panel = page.getByRole('complementary', { name: 'To-do list' })
  const block = board.locator('.ob-board-task').filter({ hasText: 'Write report' })

  await sidebar.getByRole('link', { name: 'To-do' }).click()
  await list.getByLabel('New to-do title').fill('Write report')
  await list.getByLabel('New to-do title').press('Enter')
  await expect(list.getByRole('checkbox', { name: 'Done: Write report' })).toBeVisible()

  // Drag from the panel to 14:00 (the board is 2400px tall at zoom 1.0: 100px per hour).
  await sidebar.getByRole('link', { name: 'Today' }).click()
  await page.getByRole('button', { name: 'To-do list', exact: true }).click()
  await board.locator('.ob-board-scroll').evaluate((element) => {
    element.scrollTop = 1300
  })
  await panel
    .getByRole('listitem')
    .filter({ hasText: 'Write report' })
    .dragTo(board.locator('.ob-board-task-layer').first(), { targetPosition: { x: 200, y: 1400 } })
  await expect(block.locator('.ob-board-task-time')).toContainText('14:00')
  await expect(block.getByRole('img', { name: 'From your to-do list' })).toBeVisible()
  await expect(panel.getByText(/Scheduled .*14:00/)).toBeVisible()

  // Tick the block: the to-do is done.
  await block.getByRole('button', { name: 'Mark as done' }).click()
  await expect(panel.getByRole('checkbox', { name: 'Done: Write report' })).toHaveCount(0)
  await sidebar.getByRole('link', { name: 'To-do' }).click()
  await list.getByRole('button', { name: 'Done', exact: true }).click()
  await list.getByRole('checkbox', { name: 'Done: Write report' }).click()
  await expect(list.getByRole('checkbox', { name: 'Done: Write report' })).toHaveCount(0)

  // Undo the tick, then the drop: the to-do stays, unscheduled.
  await sidebar.getByRole('link', { name: 'Today' }).click()
  const undo = board.getByRole('button', { name: 'Undo', exact: true })
  await expect(block).toBeVisible()
  await undo.click()
  await expect(page.getByText(/^Undone: Mark /)).toBeVisible()
  await undo.click()
  await expect(block).toHaveCount(0)
  await expect(panel.getByRole('checkbox', { name: 'Done: Write report' })).toBeVisible()
  await expect(panel.getByText(/Scheduled /)).toHaveCount(0)

  // Schedule without dragging.
  await panel.getByRole('button', { name: 'Schedule to-do: Write report' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Start time').fill('16:00')
  await dialog.getByRole('button', { name: 'Schedule', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(block.locator('.ob-board-task-time')).toContainText('16:00')
})
