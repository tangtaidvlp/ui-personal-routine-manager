import { expect, test } from '@playwright/test'
import { registerAndOnboard, openAddTask } from './helpers.ts'

/** F013 US1: keep up to 3 goals on the Personal Setting page (quickstart A1–A4). */
test('personal setting: add, edit, limit and delete goals', async ({ page }) => {
  await registerAndOnboard(page)

  await page.locator('.app-sidebar').getByRole('link', { name: 'Personal setting' }).click()
  await expect(page).toHaveURL(/#\/personal-setting/)
  const goals = page.getByRole('region', { name: 'Your goals' })
  await expect(goals.getByText("You haven't set any goals yet.")).toBeVisible()

  // Add a goal; it survives a reload.
  const dialog = page.getByRole('dialog')
  const goalField = dialog.getByLabel('Goal', { exact: true })
  const save = dialog.getByRole('button', { name: 'Save' })
  await goals.getByRole('button', { name: 'Add a goal' }).click()
  await goalField.fill('  Run a 10k by March  ')
  await dialog.getByLabel('How should Buddy help? (optional)').fill('Keep me training 3 times a week')
  await save.click()
  await expect(goals.getByText('Run a 10k by March')).toBeVisible()
  await page.reload()
  await expect(goals.getByText('Run a 10k by March')).toBeVisible()
  await expect(goals.getByText('Keep me training 3 times a week')).toBeVisible()

  // Edit it.
  await goals.getByRole('button', { name: 'Change goal: Run a 10k by March' }).click()
  await goalField.fill('Run a half marathon')
  await save.click()
  await expect(goals.getByText('Run a half marathon')).toBeVisible()

  // A blank goal is refused on the spot.
  await goals.getByRole('button', { name: 'Add a goal' }).click()
  await save.click()
  await expect(dialog.getByText('Goal is required.')).toBeVisible()
  await goalField.fill('Sleep by 11 PM')
  await save.click()

  // The third goal reaches the limit.
  await goals.getByRole('button', { name: 'Add a goal' }).click()
  await goalField.fill('Read 20 pages a day')
  await save.click()
  await expect(goals.getByText('Read 20 pages a day')).toBeVisible()
  await expect(goals.getByRole('button', { name: 'Add a goal' })).toHaveCount(0)
  await expect(goals.getByText("That's all 3 goals. Delete one to add another.")).toBeVisible()

  // Delete: Cancel keeps the goal, Delete removes it.
  const confirm = page.getByRole('alertdialog')
  await goals.getByRole('button', { name: 'Change goal: Sleep by 11 PM' }).click()
  await dialog.getByRole('button', { name: 'Delete' }).click()
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await dialog.getByRole('button', { name: 'Delete' }).click()
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expect(goals.getByText('Sleep by 11 PM')).toHaveCount(0)
  await expect(goals.getByRole('button', { name: 'Add a goal' })).toBeFocused()
})

/** F014 US1: choose Buddy's tone; it is saved to the account (quickstart A1–A2). */
test('personal setting: choose Buddy tone and keep it after a reload', async ({ page }) => {
  await registerAndOnboard(page)

  await page.locator('.app-sidebar').getByRole('link', { name: 'Personal setting' }).click()
  const tone = page.getByRole('region', { name: 'How Buddy talks' })
  await expect(tone.getByRole('radio')).toHaveCount(6)
  await expect(tone.getByRole('radio', { name: /Balanced/ })).toBeChecked()

  await tone.getByRole('radio', { name: 'Warm Anchor' }).check()
  await expect(tone.getByText('Saved.')).toBeVisible()

  await page.reload()
  await expect(tone.getByRole('radio', { name: 'Warm Anchor' })).toBeChecked()
  await expect(tone.getByRole('radio', { name: /Balanced/ })).not.toBeChecked()
})

/** F013 US4 / F022: chat with Buddy about goals from the Buddy panel; the conversation is kept (quickstart E1). */
test('personal setting: chat with Buddy and keep the conversation', async ({ page }) => {
  await registerAndOnboard(page)

  await page.locator('.app-sidebar').getByRole('link', { name: 'Personal setting' }).click()
  await page.getByRole('button', { name: 'Open Buddy' }).click()
  await page.getByRole('textbox', { name: 'Message Buddy' }).fill('help me set a sleep goal')
  await page.getByRole('button', { name: 'Send message' }).click()
  // The test backend uses the mock AI, which echoes the message.
  await expect(page.getByText(/Mock Buddy .*help me set a sleep goal/)).toBeVisible()

  // Opening the panel stored "open", so it is already open after the reload.
  await page.reload()
  await expect(page.getByText(/Mock Buddy .*help me set a sleep goal/)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Your goals' })).toBeVisible()
})

/** F013 US5: Buddy checks a goal on save; a refused goal isn't saved (quickstart F1–F2). */
test('personal setting: Buddy refuses an unrealistic goal and its suggestion can be saved', async ({ page }) => {
  await registerAndOnboard(page)

  await page.locator('.app-sidebar').getByRole('link', { name: 'Personal setting' }).click()
  const goals = page.getByRole('region', { name: 'Your goals' })
  await goals.getByRole('button', { name: 'Add a goal' }).click()
  const dialog = page.getByRole('dialog')
  // The test backend's mock reviewer refuses text containing "impossible".
  await dialog.getByLabel('Goal', { exact: true }).fill('Do the impossible every day')
  await dialog.getByRole('button', { name: 'Save' }).click()

  const review = dialog.getByRole('alert')
  await expect(review).toContainText("Buddy can't save this goal yet")
  await expect(dialog.getByLabel('Goal', { exact: true })).toHaveValue('Do the impossible every day')

  await review.getByRole('button', { name: 'Use suggestion' }).click()
  await expect(dialog.getByLabel('Goal', { exact: true })).toHaveValue('Take one small step toward it each day')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await expect(goals.getByRole('button', { name: /^Change goal:/ })).toHaveText(/Take one small step toward it each day/)
})

/** F021 US3: "What Buddy noticed" (on Analytics since F025) shows its empty state for a new user. */
test('analytics: What Buddy noticed shows its empty state', async ({ page }) => {
  await registerAndOnboard(page)

  await page.locator('.app-sidebar').getByRole('link', { name: 'Analytics' }).click()
  const noticed = page.getByRole('region', { name: 'What Buddy noticed' })
  await expect(noticed.getByText('Nothing noticed yet. Buddy looks at your last week once a day.')).toBeVisible()
})

/** F026: add a category, use it on a task, delete it; the task becomes uncategorised. */
test('personal setting: a category is used on a task and its deletion clears it', async ({ page }) => {
  await registerAndOnboard(page)

  await page.locator('.app-sidebar').getByRole('link', { name: 'Personal setting' }).click()
  const categories = page.getByRole('region', { name: 'Categories' })
  const dialog = page.getByRole('dialog')
  await categories.getByRole('button', { name: 'Add a category' }).click()
  await dialog.getByLabel('Category name').fill('Deep focus')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(categories.getByRole('button', { name: 'Change category: Deep focus' })).toBeVisible()

  await page.locator('.app-sidebar').getByRole('link', { name: 'Today' }).click()
  const board = page.locator('.dr-canvas-card')
  await openAddTask(board)
  await dialog.getByRole('textbox', { name: 'Task name' }).fill('Write report')
  await dialog.getByRole('radio', { name: 'Deep focus' }).check({ force: true })
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()
  // The card shows no category (F034); the task's dialog does.
  const card = board.locator('.ob-board-task').filter({ hasText: 'Write report' })
  await card.click()
  await expect(dialog.getByRole('radio', { name: 'Deep focus' })).toBeChecked()
  await dialog.getByRole('button', { name: 'Cancel' }).click()

  await page.locator('.app-sidebar').getByRole('link', { name: 'Personal setting' }).click()
  await categories.getByRole('button', { name: 'Change category: Deep focus' }).click()
  await dialog.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(categories.getByRole('button', { name: 'Change category: Deep focus' })).toHaveCount(0)

  await page.locator('.app-sidebar').getByRole('link', { name: 'Today' }).click()
  await card.click()
  await expect(dialog.getByRole('radio', { name: 'No category' })).toBeChecked()
})
