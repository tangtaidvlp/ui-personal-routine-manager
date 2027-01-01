import { expect, test } from '@playwright/test'
import { registerAndOnboard, setTime } from './helpers.ts'

/** F030: keep to-dos, put them on the timeline, and keep both sides in step. */
test('to-do: add, drag to the timeline, tick, untick, undo, schedule from the panel', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const sidebar = page.locator('.app-sidebar')
  const list = page.getByRole('region', { name: 'Your to-dos' })
  const board = page.locator('.dr-canvas-card')
  const panel = page.getByRole('complementary', { name: 'To-do' })
  const block = board.locator('.ob-board-task').filter({ hasText: 'Write report' })

  await sidebar.getByRole('link', { name: 'To-do list' }).click()
  await list.getByLabel('Add a to-do').fill('Write report')
  await list.getByLabel('Add a to-do').press('Enter')
  await expect(list.getByRole('button', { name: 'Edit to-do: Write report' })).toBeVisible()

  // Drag from the panel to 14:00 (144px per hour on a wide screen at zoom 1.0).
  await sidebar.getByRole('link', { name: 'Today' }).click()
  await page.getByRole('button', { name: 'To-do', exact: true }).click()
  await board.locator('.ob-board-scroll').evaluate((element) => {
    element.scrollTop = 1800
  })
  await panel
    .getByRole('listitem')
    .filter({ hasText: 'Write report' })
    .dragTo(board.locator('.ob-board-task-layer').first(), { targetPosition: { x: 200, y: 14 * 144 } })
  await expect(block.locator('.ob-board-task-time')).toContainText('14:00')
  await expect(panel.getByText(/Scheduled .*14:00/)).toBeVisible()

  // Tick the block: the to-do is done.
  await block.getByRole('button', { name: 'Mark as done' }).click()
  await expect(panel.getByRole('button', { name: 'Edit to-do: Write report' })).toHaveCount(0)
  await panel.getByRole('link', { name: 'Manage' }).click()
  await expect(page).toHaveURL(/#\/todos/)
  await expect(list.getByText('1 task', { exact: true })).toBeVisible()
  await list.getByRole('button', { name: 'Done', exact: true }).click()
  // A finished to-do is only to look at: nothing in its row can be clicked.
  const doneRow = list.getByRole('region', { name: 'Done to-dos' }).getByRole('listitem')
  await expect(doneRow).toHaveText('Write report')
  await expect(doneRow.locator('button, input, a')).toHaveCount(0)

  // Undo the tick, then the drop: the to-do stays, unscheduled.
  await sidebar.getByRole('link', { name: 'Today' }).click()
  const undo = board.getByRole('button', { name: 'Undo', exact: true })
  await expect(block).toBeVisible()
  await undo.click()
  await expect(page.getByText(/^Undone: Mark /)).toBeVisible()
  await undo.click()
  await expect(block).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Edit to-do: Write report' })).toBeVisible()
  await expect(panel.getByText(/Scheduled /)).toHaveCount(0)

  // The same rows as on the page: the title opens the to-do, its menu finishes it, and here it can be undone.
  await panel.getByRole('button', { name: 'Edit to-do: Write report' }).click()
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Title' })).toHaveValue('Write report')
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await panel.getByRole('button', { name: 'Options: Write report' }).click()
  await panel.getByRole('button', { name: 'Mark as done' }).click()
  await panel.getByRole('button', { name: 'Undo: Write report' }).click()
  await expect(panel.getByRole('button', { name: 'Edit to-do: Write report' })).toBeVisible()

  // Schedule without dragging.
  await panel.getByRole('button', { name: 'Options: Write report' }).click()
  await panel.getByRole('button', { name: 'Schedule', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await setTime(dialog, 'Start', '16:00')
  await dialog.getByRole('button', { name: 'Schedule', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(block.locator('.ob-board-task-time')).toContainText('16:00')
})

/** F037: priority from the add field and the menu, Filter, delete. */
for (const [device, viewport] of [['web', { width: 1280, height: 900 }], ['phone', { width: 320, height: 700 }]] as const) {
  test(`to-do page (${device}): priority, menu, filter and delete`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await registerAndOnboard(page)
    await page.goto('#/todos')
    const list = page.getByRole('region', { name: 'Your to-dos' })
    const field = list.getByLabel('Add a to-do')

    await list.getByRole('button', { name: 'Add a priority' }).click()
    await field.fill('Pay rent')
    await list.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(list.getByRole('img', { name: 'High priority' })).toBeVisible()

    await list.getByRole('button', { name: 'Options: Pay rent' }).click()
    const actions = device === 'phone' ? page.getByRole('dialog', { name: 'To-do options' }) : list
    await actions.getByRole('button', { name: 'Medium' }).click()
    await expect(list.getByRole('img', { name: 'Medium priority' })).toBeVisible()
    await actions.getByRole('button', { name: 'Edit', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit to-do' })
    await dialog.getByRole('button', { name: '30m' }).click()
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toBeHidden()

    const filter = page.getByRole('button', { name: /^Filter/ })
    await filter.click()
    await list.getByRole('button', { name: /^Overdue/ }).click()
    await expect(list.getByText('No to-dos here.')).toBeVisible()
    await expect(filter).toHaveAccessibleName(/1 active/)
    await list.getByRole('button', { name: 'Clear' }).click()
    await filter.click()

    await list.getByRole('button', { name: 'Edit to-do: Pay rent' }).click()
    await dialog.getByRole('button', { name: 'Delete' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
    await expect(list.getByText('Nothing to do yet.')).toBeVisible()
    await expect(dialog).toBeHidden()
  })
}
