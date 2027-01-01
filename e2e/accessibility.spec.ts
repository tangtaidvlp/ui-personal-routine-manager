import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { isWide, openAddTask, openBuddyButton, registerAndOnboard, setLength } from './helpers.ts'

/** F042 FR-004: every signed-in page and its open states pass WCAG 2.2 AA (sign-in and setup: `sign-in-onboarding`). */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

// The one exception (rules §2): white hours on the green and orange parts of the usage bar.
const USAGE_BAR = '[data-usage-bar]'

async function expectAccessible(page: Page, state: string) {
  // A colour read halfway through a transition is not what the user sees.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)))
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).exclude(USAGE_BAR).analyze()
  const found = violations.flatMap((v) => v.nodes.map((node) => `${v.id} ${node.target.join(' ')}: ${node.failureSummary}`))
  expect.soft(found, state).toEqual([])
}

async function openPage(page: Page, path: string, heading: string | RegExp) {
  await page.goto(`#/${path}`)
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
  await expect(page.getByText(/^Loading/)).toHaveCount(0)
}

/** A task, a to-do and a lesson, so the pages are checked with content. */
async function addContent(page: Page) {
  await openAddTask(page.locator('.dr-canvas-card'))
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: 'Task name' }).fill('Deep work')
  await setLength(dialog, 90)
  await dialog.getByRole('radio', { name: 'Work & Study' }).check()
  await dialog.locator('button[type="submit"]').click()
  await expect(dialog).toBeHidden()

  await openPage(page, 'todos', 'To-do')
  const field = page.getByLabel('Add a to-do')
  await field.fill('Pay the phone bill')
  await field.press('Enter')
  await expect(page.getByRole('button', { name: 'Edit to-do: Pay the phone bill' })).toBeVisible()

  await openPage(page, 'lessons', 'Lessons')
  await page.getByRole('button', { name: 'Write a lesson' }).click()
  await page.getByRole('dialog').getByRole('textbox').fill('A short walk beats a second coffee.')
  await page.getByRole('dialog').locator('button[type="submit"]').click()
  await expect(page.getByRole('dialog')).toBeHidden()
}

for (const scheme of ['light', 'dark'] as const) {
  for (const width of [1440, 390]) {
    test(`no axe violations on any page (${width}px, ${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 844 })
      await registerAndOnboard(page)
      await addContent(page)

      await openPage(page, 'today', /\d/)
      await expectAccessible(page, 'today timeline')
      const tools = page.getByRole('group', { name: 'Timeline controls' })
      await tools.getByRole('button', { name: 'More', exact: true }).click()
      await expectAccessible(page, 'today "…" menu')
      await tools.getByRole('button', { name: 'Add a task' }).click()
      await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Task name' })).toBeVisible()
      await expectAccessible(page, 'task form')
      await page.getByRole('button', { name: /^Ends / }).click()
      await expectAccessible(page, 'task form, time picker')
      // The first Escape closes the time picker.
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Circle', exact: true }).click()
      await expectAccessible(page, 'today circle')
      await page.getByRole('button', { name: 'Timeline', exact: true }).click()

      await openPage(page, 'todos', 'To-do')
      await expectAccessible(page, 'to-dos')
      await page.getByRole('button', { name: 'Options: Pay the phone bill' }).click()
      await expectAccessible(page, 'to-do options')
      await page.keyboard.press('Escape')

      await openPage(page, 'default-routine', 'Default routine')
      await expectAccessible(page, 'default routine')
      await openPage(page, 'personal-setting', /Personal setting/i)
      await expectAccessible(page, 'personal setting')
      await openPage(page, 'lessons', 'Lessons')
      await expectAccessible(page, 'lessons')
      await openPage(page, 'analytics', 'Analytics')
      await expectAccessible(page, 'analytics')
      await openPage(page, 'profile', 'Profile')
      await expectAccessible(page, 'profile')

      if (!isWide(page)) {
        await openPage(page, 'more', 'More')
        await expectAccessible(page, 'more')
        await openBuddyButton(page).click()
        await expect(page.getByRole('dialog', { name: 'Buddy' })).toBeVisible()
        await expectAccessible(page, 'Buddy card')
      }
    })
  }
}
