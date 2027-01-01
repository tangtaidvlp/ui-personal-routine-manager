import { expect, test, type Page } from '@playwright/test'
import { registerAndOnboard, signOut } from './helpers.ts'

/** F032 (specs/.done.F032-app-shell): every page through the tab bar and More, with no sideways scroll (SC-001, SC-002). */

const tabBar = (page: Page) => page.getByRole('navigation', { name: 'Main' })
const tab = (page: Page, name: string) => tabBar(page).getByRole('link', { name, exact: true })

async function expectPage(page: Page, path: string) {
  await expect(page).toHaveURL(new RegExp(`#/${path}$`))
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, `sideways scroll on ${path}`).toBeLessThanOrEqual(0)
}

for (const width of [390, 320]) {
  test(`phone: every page is reachable from the tab bar (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await registerAndOnboard(page)
    await expectPage(page, 'today')

    for (const [name, path] of [['To-do list', 'todos'], ['Lessons', 'lessons'], ['Today', 'today'], ['More', 'more']]) {
      await tab(page, name).click()
      await expectPage(page, path)
      await expect(tab(page, name)).toHaveAttribute('aria-current', 'page')
    }

    for (const [name, path] of [['Default routine', 'default-routine'], ['Personal setting', 'personal-setting'], ['Analytics', 'analytics']]) {
      await page.getByRole('navigation', { name: 'More pages' }).getByRole('link', { name }).click()
      await expectPage(page, path)
      await expect(tab(page, 'More')).toHaveAttribute('aria-current', 'true')
      await page.getByRole('link', { name: 'Back to More' }).click()
      await expectPage(page, 'more')
    }

    const buddy = tabBar(page).getByRole('button', { name: 'Buddy' })
    await buddy.click()
    await page.getByRole('button', { name: 'Close Buddy' }).click()
    await expect(buddy).toBeFocused()

    await signOut(page)
  })
}
