import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { newTestUser, openBuddyButton, registerAndOnboard, signOut, signUpAndOnboard } from './helpers.ts'

/**
 * F022 (specs/F022-unified-buddy-chat): one Buddy panel in the shell, one conversation across pages,
 * a page refresh after Buddy changes data, and an automated WCAG 2.2 AA check (SC-005).
 * Needs the backend with the mock AI (`SPRING_AI_ACTIVE=false`): it echoes the message and
 * understands `add <name> at HH:mm` on Today.
 */

const openBuddy = openBuddyButton
const hideBuddy = (page: Page) => page.getByRole('button', { name: 'Hide Buddy' })
const messageBox = (page: Page) => page.getByRole('textbox', { name: 'Message Buddy' })
const sidebarLink = (page: Page, name: string) => page.locator('.app-sidebar').getByRole('link', { name })

async function send(page: Page, text: string) {
  await messageBox(page).fill(text)
  await page.getByRole('button', { name: 'Send message' }).click()
}

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

test('one conversation follows the user across pages; the panel keeps its state', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await registerAndOnboard(page, { keepCheckIn: true })

  // Open by default on a wide screen, without taking focus.
  await expect(page.locator('#buddy-panel')).toBeVisible()
  await expect(messageBox(page)).not.toBeFocused()

  await send(page, 'hello')
  await expect(page.getByRole('log', { name: 'Buddy conversation' }).getByText(/Mock Buddy .*hello/)).toBeVisible()
  await messageBox(page).fill('unsent text')

  // Another page: the panel stays open with the same messages and the unsent text.
  await sidebarLink(page, 'Personal Settings').click()
  await expect(page).toHaveURL(/#\/personal-setting/)
  await expect(page.locator('#buddy-panel')).toBeVisible()
  await expect(page.getByRole('log').getByText('hello', { exact: true })).toBeVisible()
  await expect(page.getByRole('log').getByText(/Mock Buddy .*hello/)).toBeVisible()
  await expect(messageBox(page)).toHaveValue('unsent text')

  // The per-page chats are gone (SC-004).
  await expect(page.getByRole('button', { name: /Chat with Buddy|Show Buddy chat|Hide Buddy chat/ })).toHaveCount(0)

  // Hide returns focus to the face in the header; the choice survives a reload; opening again keeps the stored messages.
  await hideBuddy(page).click()
  await expect(openBuddy(page)).toBeFocused()
  await page.reload()
  await expect(page.locator('#buddy-panel')).toBeHidden()
  await openBuddy(page).click()
  await expect(page.getByRole('log').getByText(/Mock Buddy .*hello/)).toBeVisible()

  // Sign out with the panel open; a new user on this device still sees the hidden panel and none of these messages.
  await signOut(page)
  const other = newTestUser()
  await signUpAndOnboard(page, other)
  await expect(page.locator('#buddy-panel')).toBeHidden()
  await openBuddy(page).click()
  await expect(messageBox(page)).toBeFocused()
  await expect(page.getByText(/Mock Buddy .*hello/)).toHaveCount(0)
})

for (const width of [1440, 390]) {
  test(`a long conversation scrolls in its panel, never the page (${width}px, B022)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 })
    await registerAndOnboard(page)
    await openBuddy(page).click()
    await send(page, 'long message '.repeat(140))
    const thread = page.getByRole('log', { name: 'Buddy conversation' })
    await expect(thread.getByText(/Mock Buddy .*long message/)).toBeVisible()

    const hiddenHeight = (element: Element) => element.scrollHeight - element.clientHeight
    expect(await thread.evaluate(hiddenHeight)).toBeGreaterThan(600)
    // The newest message is in view.
    await expect.poll(() => thread.evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop)).toBeLessThan(2)
    expect(await page.locator('html').evaluate(hiddenHeight)).toBe(0)
    expect(await page.locator('#buddy-panel').evaluate(hiddenHeight)).toBe(0)
  })
}

for (const width of [1440, 390]) {
  test(`a short conversation starts at the top and grows down (${width}px, B023)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1200 })
    await registerAndOnboard(page)
    await openBuddy(page).click()
    const thread = page.getByRole('log', { name: 'Buddy conversation' })
    const greeting = thread.getByText(/^Hey! I can see the page/)
    const greetingOffset = async () => (await greeting.boundingBox())!.y - (await thread.boundingBox())!.y

    // The card slides in on a phone, so wait for the position to settle.
    await expect.poll(greetingOffset).toBeLessThan(60)
    const offsetBefore = await greetingOffset()

    await send(page, 'hello')
    await expect(thread.getByText(/Mock Buddy .*hello/)).toBeVisible()
    expect(await greetingOffset()).toBeCloseTo(offsetBefore, 0)
  })
}

test('a Buddy change shows on the board without a reload and undoes in one step', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await registerAndOnboard(page)
  await openBuddy(page).click()

  await send(page, 'add Yoga at 18:00')
  await expect(page.locator('.dr-canvas-card .ob-board-task').filter({ hasText: 'Yoga' })).toBeVisible({ timeout: 2000 + 3000 })

  await page.getByRole('button', { name: 'Undo' }).first().click()
  await expect(page.locator('.dr-canvas-card .ob-board-task').filter({ hasText: 'Yoga' })).toHaveCount(0)
})

test('phone: Buddy is a card over the dimmed page, closed by the dark area or the arrow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await registerAndOnboard(page)
  const card = page.getByRole('dialog', { name: 'Buddy' })

  await openBuddy(page).click()
  await expect(messageBox(page)).toBeFocused()
  // 60% of the screen from the bottom, 16px from the edges; the top of the day stays in view (SC-001).
  const box = (await card.boundingBox())!
  expect(Math.round(box.x)).toBe(16)
  expect(Math.round(box.y)).toBe(Math.round(844 * 0.4))
  expect(Math.round(844 - box.y - box.height)).toBe(16)
  // The page behind a modal card can't be reached.
  const todoTab = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'To-do List' })
  await todoTab.focus()
  await expect(todoTab).not.toBeFocused()

  await send(page, 'hello')
  await expect(card.getByText(/Mock Buddy .*hello/)).toBeVisible()
  await messageBox(page).fill('unsent text')

  await page.mouse.click(195, 60)
  await expect(card).toBeHidden()
  await expect(openBuddy(page)).toBeFocused()

  await openBuddy(page).click()
  await expect(messageBox(page)).toHaveValue('unsent text')
  await page.getByRole('button', { name: 'Close Buddy' }).click()
  await expect(card).toBeHidden()
})

for (const scheme of ['light', 'dark'] as const) {
  for (const width of [1440, 320]) {
    test(`axe: open panel has no WCAG 2.2 AA violations (${width}px, ${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.setViewportSize({ width, height: 900 })
      await registerAndOnboard(page)
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
      await openBuddy(page).click()
      await send(page, 'hello')
      await expect(page.getByRole('log').getByText(/Mock Buddy .*hello/)).toBeVisible()

      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).include('#buddy-panel').analyze()
      expect(results.violations).toEqual([])
    })
  }
}
