import { expect, test, type Page } from '@playwright/test'
import { registerAndOnboard, openAddTask } from './helpers.ts'

/** F016 Radial 24H View (specs/.done.F016-radial-24h-view/quickstart.md rows 1-6). */

test('Today circle view', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')

  await openAddTask(board)
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: 'Task name' }).fill('Circle task')
  await dialog.getByRole('textbox', { name: 'Start time' }).fill('09:00')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()

  const circle = page.getByRole('button', { name: 'Circle', exact: true })
  await circle.click()
  await expect(circle).toHaveAttribute('aria-pressed', 'true')
  const label = page.getByRole('button', { name: /^Circle task, 09:00 to/ })
  await expect(label).toBeVisible()

  // Clicking a label opens the task dialog.
  await label.click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: /cancel|close/i }).first().click()
  await expect(dialog).toBeHidden()

  // The choice survives a reload.
  await page.reload()
  await expect(page.getByRole('button', { name: 'Circle', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: /^Circle task, 09:00 to/ })).toBeVisible()

  // A second task at 09:45: dragging past it must still save (the arc order in the DOM must not move the dragged arc).
  await openAddTask(board)
  await dialog.getByRole('textbox', { name: 'Task name' }).fill('Blocker')
  await dialog.getByRole('textbox', { name: 'Start time' }).fill('09:45')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('button', { name: /^Blocker, 09:45 to/ })).toBeVisible()

  // Dragging the arc one hour clockwise swaps it with the passed task (the svg is decorative, so locate the arc by class).
  const centre = await page.locator('[data-radial-middle]').boundingBox()
  if (!centre) throw new Error('circle not rendered')
  const cx = centre.x + centre.width / 2
  const cy = centre.y + centre.height / 2
  // Arcs have no name and their DOM order is by id: take the one earliest on the clock (09:00, not 09:45).
  const boxes = await page.locator('[data-radial-arc]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))
  const clockAngle = (b: { x: number; y: number; width: number; height: number }) =>
    (Math.atan2(b.x + b.width / 2 - cx, cy - (b.y + b.height / 2)) + 2 * Math.PI) % (2 * Math.PI)
  const arc = boxes.sort((p, q) => clockAngle(p) - clockAngle(q))[0]
  const gx = arc.x + arc.width / 2
  const gy = arc.y + arc.height / 2
  const turn = Math.PI / 12 // 15° = 1 hour
  const tx = cx + (gx - cx) * Math.cos(turn) - (gy - cy) * Math.sin(turn)
  const ty = cy + (gx - cx) * Math.sin(turn) + (gy - cy) * Math.cos(turn)
  await page.mouse.move(gx, gy)
  await page.mouse.down()
  await page.mouse.move(tx, ty, { steps: 10 })
  await page.mouse.up()
  // Overlay-off tasks swap (F019: same rule as the Timeline): the dragged task takes the passed one's place.
  await expect(page.getByRole('button', { name: /^Circle task, 09:45 to/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Blocker, 09:00 to/ })).toBeVisible()
  await expect(dialog).toBeHidden()

  // Back to the timeline.
  await page.getByRole('button', { name: 'Timeline', exact: true }).click()
  await expect(page.locator('.dr-page')).toHaveAttribute('data-board-view', 'vertical')
  await expect(page.locator('.ob-board-task').filter({ hasText: 'Circle task' })).toBeVisible()
})

test('Default routine circle view', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  // Circle chosen on Today is also the view on Default routine.
  await page.getByRole('button', { name: 'Circle', exact: true }).click()
  await page.goto('#/default-routine')
  await expect(page.getByRole('button', { name: 'Circle', exact: true })).toHaveAttribute('aria-pressed', 'true')

  const dialog = page.getByRole('dialog')
  await openAddTask(page.locator('.ob-canvas-card'))
  await dialog.getByRole('textbox', { name: 'Task name' }).fill('Routine only')
  await dialog.getByRole('textbox', { name: 'Start time' }).fill('05:00')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()
  const label = page.getByRole('button', { name: /^Routine only, 05:00 to/ })
  await expect(label).toBeVisible()

  await label.click()
  await expect(dialog).toBeVisible()
})

/* F019: the Circle follows the Timeline's drag rules (Push mode, Overlay, 3-task limit). */

async function addCircleTask(page: Page, name: string, start: string, overlay = false) {
  const dialog = page.getByRole('dialog')
  await openAddTask(page.locator('.dr-canvas-card'))
  await dialog.getByRole('textbox', { name: 'Task name' }).fill(name)
  await dialog.getByRole('textbox', { name: 'Start time' }).fill(start)
  if (overlay) await dialog.getByRole('switch', { name: 'Can overlap other tasks' }).check()
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()
}

/** Presses the arc of the task whose middle is at `fromMinutes` and drags it round the clock by `turnMinutes` (1440 = a full turn). Releases unless `release` is false. */
async function dragCircleArc(page: Page, fromMinutes: number, turnMinutes: number, release = true) {
  const centre = await page.locator('[data-radial-middle]').boundingBox()
  if (!centre) throw new Error('circle not rendered')
  const cx = centre.x + centre.width / 2
  const cy = centre.y + centre.height / 2
  const clockAngle = (x: number, y: number) => (Math.atan2(x - cx, cy - y) + 2 * Math.PI) % (2 * Math.PI)
  // 06:00 is at the top of the clock.
  const wanted = (((fromMinutes - 360 + 1440) % 1440) / 1440) * 2 * Math.PI
  const boxes = await page.locator('[data-radial-arc]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))
  const gap = (b: { x: number; y: number; width: number; height: number }) => {
    const d = Math.abs(clockAngle(b.x + b.width / 2, b.y + b.height / 2) - wanted)
    return Math.min(d, 2 * Math.PI - d)
  }
  const arc = boxes.sort((p, q) => gap(p) - gap(q))[0]
  const gx = arc.x + arc.width / 2
  const gy = arc.y + arc.height / 2
  const turn = (turnMinutes / 1440) * 2 * Math.PI
  const tx = cx + (gx - cx) * Math.cos(turn) - (gy - cy) * Math.sin(turn)
  const ty = cy + (gx - cx) * Math.sin(turn) + (gy - cy) * Math.cos(turn)
  await page.mouse.move(gx, gy)
  await page.mouse.down()
  await page.mouse.move(tx, ty, { steps: 12 })
  if (release) await page.mouse.up()
}

const circleTask = (page: Page, name: string, start: string) => page.getByRole('button', { name: new RegExp(`^${name}, ${start} to`) })

test('Circle: Push mode pushes tasks, stops at 24:00 and stays on across views', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  await addCircleTask(page, 'Push A', '09:00')
  await addCircleTask(page, 'Push B', '10:00')
  await addCircleTask(page, 'Late A', '22:00')
  await addCircleTask(page, 'Late B', '23:00')
  await page.getByRole('button', { name: 'Circle', exact: true }).click()

  const pushMode = page.getByRole('group', { name: 'Timeline controls' }).getByRole('button', { name: /Push mode/ })
  await pushMode.click()
  await expect(pushMode).toHaveAttribute('aria-pressed', 'true')

  // Push A 30 minutes later: B follows it, and both are saved.
  await dragCircleArc(page, 9 * 60 + 15, 30)
  await expect(circleTask(page, 'Push A', '09:30')).toBeVisible()
  await expect(circleTask(page, 'Push B', '10:30')).toBeVisible()
  await page.reload()
  await expect(circleTask(page, 'Push A', '09:30')).toBeVisible()
  await expect(circleTask(page, 'Push B', '10:30')).toBeVisible()

  // The reload reset Push mode: turn it on again. No room: dragging Late A two hours later says so and closes the gap up to Late B.
  await page.getByRole('group', { name: 'Timeline controls' }).getByRole('button', { name: /Push mode/ }).click()
  await dragCircleArc(page, 22 * 60 + 15, 120, false)
  await expect(page.getByText('No space left to push. The day ends at 24:00.')).toBeVisible()
  await page.mouse.up()
  await expect(circleTask(page, 'Late A', '23:00')).toBeVisible()
  await expect(circleTask(page, 'Late B', '23:30')).toBeVisible()

  // Push mode is kept when switching to the Timeline and back.
  await page.getByRole('button', { name: 'Timeline', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Timeline controls' }).getByRole('button', { name: /Push mode/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Circle', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Timeline controls' }).getByRole('button', { name: /Push mode/ })).toHaveAttribute('aria-pressed', 'true')
})

test('Circle: Overlay-off tasks swap, and a 4th task at one moment is refused', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  await addCircleTask(page, 'Swap A', '09:00')
  await addCircleTask(page, 'Swap B', '09:30')
  for (const name of ['Stack 1', 'Stack 2', 'Stack 3']) await addCircleTask(page, name, '12:00', true)
  await addCircleTask(page, 'Mover', '15:00', true)
  await page.getByRole('button', { name: 'Circle', exact: true }).click()

  // Normal mode: A dragged past B swaps with it.
  await dragCircleArc(page, 9 * 60 + 15, 30)
  await expect(circleTask(page, 'Swap A', '09:30')).toBeVisible()
  await expect(circleTask(page, 'Swap B', '09:00')).toBeVisible()

  // Dropping Mover on the three stacked tasks is refused; it stays where it was.
  await dragCircleArc(page, 15 * 60 + 15, -180)
  await expect(page.getByRole('alert').filter({ hasText: 'A time slot can hold at most 3 tasks.' })).toBeVisible()
  await expect(circleTask(page, 'Mover', '15:00')).toBeVisible()
})

test('Phone circle: usage bar, clock and tasks are one scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')
  const dialog = page.getByRole('dialog', { name: /task/i })
  for (const hour of ['08', '10', '12', '14', '16', '18']) {
    await openAddTask(board)
    await dialog.getByRole('textbox', { name: 'Task name' }).fill(`Task ${hour}`)
    await dialog.getByRole('textbox', { name: 'Start time' }).fill(`${hour}:00`)
    await dialog.locator('button[type="submit"]').click()
    await expect(dialog).toBeHidden()
  }
  await page.getByRole('button', { name: 'Circle', exact: true }).click()

  const scroll = page.locator('[data-radial-scroll]')
  const last = page.getByRole('button', { name: /^Task 18, 18:00 to/ })
  await expect(last).toBeAttached()
  expect(await last.locator('xpath=ancestor::ul').evaluate((list) => list.scrollHeight - list.clientHeight)).toBe(0)

  await scroll.evaluate((element) => element.scrollTo(0, element.scrollHeight))
  await expect(last).toBeInViewport({ ratio: 1 })
  await expect(page.locator('[data-usage-bar]')).not.toBeInViewport()
})
