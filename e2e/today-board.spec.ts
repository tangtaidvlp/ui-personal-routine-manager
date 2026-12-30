import { expect, test, type Page } from '@playwright/test'
import { registerAndOnboard, trackAppConfig, openAddTask } from './helpers.ts'
import { OVERNIGHT_TASKS_ENABLED } from '../src/config/featureFlags.ts'

/**
 * F010 UX optimise (specs/.done.F010-ux-optimise/quickstart.md): the Today board is always live (no time
 * slider or Pause), page headers have no Sign out, the task dialog takes hours + minutes and a color.
 * F033 (specs/F033-today-header-tools): one box of tools, rare actions in "More".
 */

const toolsRow = (page: Page) => page.getByRole('group', { name: 'Timeline controls' })

test('today board: one box of tools, add a task from "More" by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  const config = trackAppConfig(page)
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')
  const tools = toolsRow(page)

  // Always live: no slider, no Pause/Resume, no clock readout, no Sign out in the header, no "Today" on today.
  await expect(page.getByRole('slider')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Pause clock|Resume live/ })).toHaveCount(0)
  await expect(page.getByText('Live', { exact: true })).toHaveCount(0)
  await expect(page.locator('.page-header').getByRole('button', { name: 'Sign out' })).toHaveCount(0)
  await expect(page.locator('.page-header').getByRole('button', { name: 'Today' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Add task|Reset day/ })).toHaveCount(0)

  for (const name of ['To-do list', 'Undo', 'Redo', 'Zoom out', 'Zoom in', 'Push mode', 'More']) {
    await expect(tools.getByRole('button', { name, exact: true })).toBeVisible()
  }
  const reflectionSwitch = tools.getByRole('button', { name: 'Reflection', exact: true })
  if (await config.reflectionEnabled()) await expect(reflectionSwitch).toBeVisible()
  else await expect(reflectionSwitch).toHaveCount(0)

  // Keyboard only: open "More", pick "Add a task".
  const more = tools.getByRole('button', { name: 'More', exact: true })
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  await expect(tools.getByRole('button', { name: 'Add a task' })).toBeFocused()
  await page.keyboard.press('Enter')

  // Task dialog: hours + minutes and a color.
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. Morning walk').fill('Deep work')
  await dialog.locator('input[type="time"]').fill('09:00')
  await dialog.getByLabel('hour', { exact: true }).fill('1')
  await dialog.getByLabel('mins', { exact: true }).fill('30')
  const firstSwatch = dialog.getByRole('radiogroup', { name: 'Task color' }).getByRole('radio').first()
  await firstSwatch.click()
  await expect(firstSwatch).toHaveAttribute('aria-checked', 'true')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()
  await expect(board.locator('.ob-board-task').filter({ hasText: 'Deep work' }).filter({ hasText: '09:00 to 10:30' })).toBeVisible()

  // Escape closes the menu and gives focus back.
  await more.click()
  await page.keyboard.press('Escape')
  await expect(tools.getByRole('button', { name: 'Add a task' })).toHaveCount(0)
  await expect(more).toBeFocused()
})

test('today board: the tools row never overflows as the middle panel narrows', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const tools = toolsRow(page)

  const expectFits = async (label: string) => {
    const overflow = await tools.evaluate((row) => {
      const edge = row.getBoundingClientRect()
      const outside = [...row.querySelectorAll('button')]
        .map((button) => button.getBoundingClientRect())
        .filter((box) => box.width > 0 && (box.left < edge.left - 0.5 || box.right > edge.right + 0.5))
      return { outside: outside.length, page: document.documentElement.scrollWidth - window.innerWidth }
    })
    expect(overflow, label).toEqual({ outside: 0, page: 0 })
  }

  for (const isBuddyOpen of [false, true]) {
    if (isBuddyOpen) await page.getByRole('button', { name: 'Open Buddy' }).click()
    for (const width of [1600, 1280, 1100, 800]) {
      await page.setViewportSize({ width, height: 900 })
      await expectFits(`${width}px, Buddy ${isBuddyOpen ? 'open' : 'closed'}`)
    }
  }

  // Narrowest: undo, redo and zoom moved into "More"; zooming keeps it open.
  await expect(tools.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0)
  await tools.getByRole('button', { name: 'More', exact: true }).click()
  await expect(tools.getByRole('button', { name: 'Undo', exact: true })).toBeVisible()
  await tools.getByRole('button', { name: 'Zoom in' }).click()
  await expect(tools.getByRole('button', { name: 'Add a task' })).toBeVisible()

  await page.setViewportSize({ width: 320, height: 700 })
  await expectFits('320px phone')
})

test('today board on a phone: tools under the timeline, add a task from the card', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')
  const tools = toolsRow(page)

  await expect(page.getByRole('button', { name: 'To-do list' })).toHaveCount(0)
  await expect(tools.getByRole('button', { name: 'Timeline' })).toBeVisible()
  await expect(tools.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0)
  // The timeline is above the tools row.
  const scroll = board.locator('.ob-board-scroll')
  expect((await scroll.boundingBox())!.y).toBeLessThan((await tools.boundingBox())!.y)

  // The dark layer and Escape both close the card, and focus returns to "More".
  const more = tools.getByRole('button', { name: 'More', exact: true })
  const card = page.getByRole('dialog', { name: 'More for this day' })
  await more.click()
  await expect(card.getByRole('button', { name: 'Undo', exact: true })).toBeDisabled()
  await page.mouse.click(10, 10)
  await expect(card).toBeHidden()
  await expect(more).toBeFocused()
  await more.click()
  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
  await expect(more).toBeFocused()

  await openAddTask(board)
  await expect(card).toBeHidden()
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. Morning walk').fill('Phone task')
  await dialog.locator('input[type="time"]').fill('09:00')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()
  await expect(board.locator('.ob-board-task').filter({ hasText: 'Phone task' })).toBeVisible()

  // Another day: "Back to today" floats above the tools.
  await page.getByRole('button', { name: 'Previous day' }).click()
  await page.getByRole('button', { name: 'Back to today' }).click()
  await expect(page.getByRole('button', { name: 'Back to today' })).toHaveCount(0)
})

// F034 (specs/F034-timeline-tasks): the cards on a touch phone.
test.describe('touch phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('today board on a phone: pinch zooms the hours without moving a task; the circle is big enough', async ({ page }) => {
    await registerAndOnboard(page)
    const board = page.locator('.dr-canvas-card')
    await openAddTask(board)
    const dialog = page.getByRole('dialog')
    await dialog.getByPlaceholder('e.g. Morning walk').fill('Pinch me')
    await dialog.locator('input[type="time"]').fill('09:00')
    await dialog.getByLabel('hour', { exact: true }).fill('1')
    await dialog.getByLabel('mins', { exact: true }).fill('0')
    await dialog.locator('button[type="submit"]').click()
    await expect(dialog).toBeHidden()

    const task = board.locator('.ob-board-task').filter({ hasText: 'Pinch me' })
    await task.evaluate((element) => element.scrollIntoView({ block: 'center' }))

    // FR-005: at least 44px to tap.
    const circle = (await task.getByRole('button', { name: 'Mark as done' }).boundingBox())!
    expect(circle.width).toBeGreaterThanOrEqual(44)
    expect(circle.height).toBeGreaterThanOrEqual(44)

    // Two fingers, the first one on the task, move apart to twice the distance.
    const before = (await task.boundingBox())!
    const middle = { x: before.x + 80, y: before.y + before.height / 2 }
    const cdp = await page.context().newCDPSession(page)
    const fingers = (type: 'touchStart' | 'touchMove', gap: number) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [
          { x: middle.x, y: middle.y - gap / 2, id: 1 },
          { x: middle.x, y: middle.y + gap / 2, id: 2 },
        ],
      })
    await fingers('touchStart', 40)
    // Longer than the hold that would start a drag.
    await page.waitForTimeout(300)
    for (const gap of [50, 60, 70, 80]) await fingers('touchMove', gap)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })

    // 64px an hour → 128px, and the time between the fingers stays where it was.
    await expect.poll(async () => Math.round((await task.boundingBox())!.height)).toBe(130)
    const after = (await task.boundingBox())!
    expect(Math.abs(after.y + after.height / 2 - middle.y)).toBeLessThan(4)
    await expect(task.locator('.ob-board-task-time')).toHaveText('09:00 to 10:00')
    await expect(page.getByRole('dialog')).toHaveCount(0)

    // Remembered with the account.
    await page.waitForTimeout(800)
    await page.reload()
    await expect.poll(async () => Math.round((await task.boundingBox())!.height)).toBe(130)

    // The keyboard still opens a task.
    await task.getByRole('button', { name: /Pinch me/ }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog').getByPlaceholder('e.g. Morning walk')).toHaveValue('Pinch me')
  })
})

// F011 (specs/.done.F011-sleep-task): one task crossing midnight is drawn as two linked parts and stays one task.
test('today board: with overnight tasks off, a task must end by 24:00', async ({ page }) => {
  test.skip(OVERNIGHT_TASKS_ENABLED, 'Overnight tasks are on (src/config/featureFlags.ts)')
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')

  await openAddTask(board)
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. Morning walk').fill('Sleep')
  await dialog.locator('input[type="time"]').fill('22:00')
  await dialog.getByLabel('hour', { exact: true }).fill('8')
  await dialog.getByLabel('mins', { exact: true }).fill('0')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog.getByText('The task must end by 24:00.')).toBeVisible()
})

test('today board: an overnight task is one task in two parts', async ({ page }) => {
  // Existing overnight tasks still show in two parts, but new ones can't be made with the toggle off.
  test.skip(!OVERNIGHT_TASKS_ENABLED, 'Overnight tasks are off (src/config/featureFlags.ts)')
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')

  await openAddTask(board)
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. Morning walk').fill('Sleep')
  await dialog.locator('input[type="time"]').fill('22:00')
  await dialog.getByLabel('hour', { exact: true }).fill('8')
  await dialog.getByLabel('mins', { exact: true }).fill('0')
  await expect(dialog.getByText('Ends 06:00 (next day)')).toBeVisible()
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()

  const sleepParts = board.getByText('22:00 to 06:00')
  await expect(sleepParts).toHaveCount(2)
  await expect(board.getByRole('button', { name: /Mark as/ })).toHaveCount(1)

  await page.reload()
  await expect(sleepParts).toHaveCount(2)

  // Clicking the after-midnight part edits the same task, and doesn't also open "Add task".
  await sleepParts.nth(1).click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(page.getByRole('dialog').getByPlaceholder('e.g. Morning walk')).toHaveValue('Sleep')
})

// F012 (specs/.done.F012-make-reset-day-reset-to-default-routine): Reset day replaces the plan with the default routine.
test('today board: Reset day replaces the day with the default routine after confirming', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)

  // Give the Weekday routine one task and copy it to the Weekend, so Today resets to it on any day
  // of the week. Today was already created from the empty routine.
  await page.goto('#/default-routine')
  const routineCard = page.locator('.ob-canvas-card')
  // No Reset day on setup boards (FR-009).
  await routineCard.getByRole('button', { name: 'More', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Reset day' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await openAddTask(routineCard)
  let dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. Morning walk').fill('Template walk')
  await dialog.locator('input[type="time"]').fill('07:00')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()

  // Copy Weekday to Weekend (US2): confirm, then the Weekend tab shows the Weekday task.
  await routineCard.getByRole('button', { name: 'More', exact: true }).click()
  await routineCard.getByRole('button', { name: 'Copy Weekday to Weekend' }).click()
  const copyConfirm = page.getByRole('alertdialog')
  await copyConfirm.getByRole('button', { name: 'Copy' }).click()
  await expect(copyConfirm).toBeHidden()
  await page.getByRole('tab', { name: 'Weekend' }).click()
  await expect(routineCard.getByText('Template walk').first()).toBeVisible()

  await page.goto('#/today')
  const board = page.locator('.dr-canvas-card')
  const more = toolsRow(page).getByRole('button', { name: 'More', exact: true })
  await openAddTask(board)
  dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. Morning walk').fill('Day only')
  await dialog.locator('input[type="time"]').fill('12:00')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()
  await expect(board.getByText('Day only', { exact: true })).toBeVisible()

  // Cancel (Escape) changes nothing and gives focus back to "More".
  const resetButton = toolsRow(page).getByRole('button', { name: 'Reset day' })
  await more.click()
  await resetButton.click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText('fresh copy of your default routine')
  await page.keyboard.press('Escape')
  await expect(confirm).toBeHidden()
  await expect(more).toBeFocused()
  await expect(board.getByText('Day only', { exact: true })).toBeVisible()

  // Confirm: the day becomes the Weekday routine, also after a reload.
  await more.click()
  await resetButton.click()
  await confirm.getByRole('button', { name: 'Reset day' }).click()
  await expect(confirm).toBeHidden()
  await expect(board.getByText('Day only', { exact: true })).toHaveCount(0)
  await expect(board.getByText('Template walk', { exact: true }).first()).toBeVisible()
  await page.reload()
  await expect(board.getByText('Template walk', { exact: true }).first()).toBeVisible()
  await expect(board.getByText('Day only', { exact: true })).toHaveCount(0)

  // Past days can't be reset.
  await page.getByRole('button', { name: 'Previous day' }).click()
  await more.click()
  await expect(resetButton).toBeDisabled()
})

// T002 (specs/.done.T002-improvement-for-ux-at-timeline-change): mouse drag (the hold is touch only, checked by hand), Push mode notice, a failed save reverts.
test('today board: mouse drag, push mode notice, failed save reverts', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')

  await openAddTask(board)
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. Morning walk').fill('Hold me')
  await dialog.locator('input[type="time"]').fill('09:00')
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()

  const task = board.locator('.ob-board-task').filter({ hasText: 'Hold me' })
  const timeLabel = task.locator('.ob-board-task-time')
  await expect(timeLabel).toContainText('09:00')

  // At zoom 1.0 on a wide screen an hour is 72px.
  const centre = async () => {
    await task.scrollIntoViewIfNeeded()
    const box = (await task.boundingBox())!
    return { x: box.x + box.width / 2, y: box.y + 10 }
  }
  // With a mouse there is no hold: pressing and moving drags at once (the hold is touch only).
  const mouseDrag = async (hours: number) => {
    const { x, y } = await centre()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + hours * 72, { steps: 10 })
    await page.mouse.up()
  }

  // Move down one hour: the new time shows and survives a reload.
  await mouseDrag(1)
  await expect(timeLabel).toContainText('10:00')
  await page.reload()
  await expect(timeLabel).toContainText('10:00')

  // Push mode on: the status notice appears.
  await toolsRow(page).getByRole('button', { name: 'Push mode' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Push mode is on' })).toBeVisible()

  // A failed save puts the task back and shows an alert.
  await page.route('**/daily-routine/tasks', (route) => route.abort())
  await mouseDrag(1)
  await expect(timeLabel).toContainText('10:00')
  await expect(page.getByRole('alert').filter({ hasText: "Your change wasn't saved" })).toBeVisible()
})

// F017 (specs/.done.F017-task-overlay): the Overlay switch is saved, and an Overlay-off task swaps instead of overlapping.
test('today board: Overlay switch is saved, Overlay-off tasks swap on drag', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')
  const dialog = page.getByRole('dialog')

  const addTask = async (name: string, start: string, hours: string, mins: string, overlay = false) => {
    await openAddTask(board)
    await dialog.getByPlaceholder('e.g. Morning walk').fill(name)
    await dialog.locator('input[type="time"]').fill(start)
    await dialog.getByLabel('hour', { exact: true }).fill(hours)
    await dialog.getByLabel('mins', { exact: true }).fill(mins)
    const overlaySwitch = dialog.getByRole('switch', { name: /Overlay/ })
    await expect(overlaySwitch).not.toBeChecked() // off for a new task
    if (overlay) await overlaySwitch.check()
    await dialog.locator('button[type="submit"]').click()
    await expect(dialog).toBeHidden()
  }

  await addTask('Swap A', '09:00', '1', '0')
  await addTask('Swap B', '10:30', '0', '30')
  await addTask('Overlay on', '14:00', '1', '0', true)

  // The switch is saved: reload, reopen.
  await page.reload()
  const taskA = board.locator('.ob-board-task').filter({ hasText: 'Swap A' })
  const taskB = board.locator('.ob-board-task').filter({ hasText: 'Swap B' })
  const onTask = board.locator('.ob-board-task').filter({ hasText: 'Overlay on' })
  await onTask.scrollIntoViewIfNeeded()
  await onTask.click({ position: { x: 20, y: 20 } })
  await expect(dialog.getByRole('switch', { name: /Overlay/ })).toBeChecked()
  await dialog.getByRole('button', { name: 'Cancel' }).click()

  // Drag A down 1h (its end passes B's midpoint): A and B swap, B keeps its place relative to the gap.
  await taskA.scrollIntoViewIfNeeded()
  const box = (await taskA.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + 20
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + 72, { steps: 10 })
  await page.mouse.up()
  await expect(taskA.locator('.ob-board-task-time')).toContainText('10:00')
  await expect(taskB.locator('.ob-board-task-time')).toContainText('09:00')

  await page.reload()
  await expect(taskA.locator('.ob-board-task-time')).toContainText('10:00')
  await expect(taskB.locator('.ob-board-task-time')).toContainText('09:00')
})

// F017: in Push mode a downward push closes the gaps from the bottom up and says when there's no room left.
test('today board: Push mode squeezes the gaps before 24:00, then says there is no room', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await registerAndOnboard(page)
  const board = page.locator('.dr-canvas-card')
  for (const [name, time] of [['Late A', '22:00'], ['Late B', '23:00']]) {
    await openAddTask(board)
    const dialog = page.getByRole('dialog')
    await dialog.getByPlaceholder('e.g. Morning walk').fill(name)
    await dialog.locator('input[type="time"]').fill(time)
    await dialog.locator('button[type="submit"]').click()
    await expect(dialog).toBeHidden()
  }
  await toolsRow(page).getByRole('button', { name: 'Push mode' }).click()

  // Drag Late A down 2 hours (72px per hour): Late B stops at 23:30-24:00, Late A closes the gap up to it.
  const taskA = board.locator('.ob-board-task').filter({ hasText: 'Late A' })
  await taskA.scrollIntoViewIfNeeded()
  const box = (await taskA.boundingBox())!
  // Grab it near its left edge: the centred "Push mode is on" notice sits over the middle of the task.
  const grabX = box.x + 60
  await page.mouse.move(grabX, box.y + 10)
  await page.mouse.down()
  await page.mouse.move(grabX, box.y + 10 + 144, { steps: 10 })
  await expect(page.getByText('No space left to push. The day ends at 24:00.')).toBeVisible()
  await page.mouse.up()

  await expect(taskA.locator('.ob-board-task-time')).toContainText('23:00 to 23:30')
  await expect(board.locator('.ob-board-task').filter({ hasText: 'Late B' }).locator('.ob-board-task-time')).toContainText('23:30 to 00:00')
})

// F020 (specs/F020-activity-history): the app tells the server the device time zone, and Today uses the device-local date.
test.describe('device time zone', () => {
  test.use({ timezoneId: 'Pacific/Kiritimati' })

  test('sends the device zone after sign-in and Today shows the device-local date', async ({ page }) => {
    const sent: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'PUT' && /\/api\/v1\/users\/[^/]+\/time-zone$/.test(request.url())) {
        sent.push(request.postData() ?? '')
      }
    })
    await page.setViewportSize({ width: 1600, height: 900 })
    await registerAndOnboard(page)

    expect(sent.map((body) => JSON.parse(body))).toEqual([{ timeZone: 'Pacific/Kiritimati' }])

    const localToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Kiritimati' }).format(new Date())
    await expect(page.locator('.dr-page input[type="date"]')).toHaveValue(localToday)

    const board = page.locator('.dr-canvas-card')
    await openAddTask(board)
    const dialog = page.getByRole('dialog')
    await dialog.getByPlaceholder('e.g. Morning walk').fill('Zone walk')
    await dialog.locator('input[type="time"]').fill('07:00')
    await dialog.locator('button[type="submit"]').click()
    await expect(dialog).toBeHidden()
    await expect(board.locator('.ob-board-task').filter({ hasText: 'Zone walk' })).toBeVisible()
  })
})
