import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { newTestUser, signUp, verifyEmail } from './helpers.ts'

/** F041: sign-in, sign-up, intro slides, tour and the setup screen pass WCAG 2.2 AA (FR-004). */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()
  expect(results.violations).toEqual([])
}

test('the three sign-in screens fit 320px without sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const expectNoSidewaysScroll = () => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  await page.goto('#/auth')
  await expectNoSidewaysScroll()
  await page.getByRole('button', { name: 'Create an account' }).click()
  await expectNoSidewaysScroll()
  await page.getByRole('button', { name: 'Sign in' }).click()
  await signUp(page, newTestUser())
  await expectNoSidewaysScroll()
})

for (const scheme of ['light', 'dark'] as const) {
  for (const width of [1440, 390]) {
    test(`a new user signs up and sets up, without axe violations (${width}px, ${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await page.setViewportSize({ width, height: 844 })
      const user = newTestUser()

      await page.goto('#/auth')
      await expectAccessible(page)

      // A failed sign-in shows the message and keeps what was typed.
      const form = page.getByRole('form', { name: 'Sign in' })
      await form.getByLabel('Email').fill(user.email)
      await form.getByLabel('Password', { exact: true }).fill(user.password)
      await form.getByRole('button', { name: 'Sign in' }).click()
      await expect(form.getByRole('alert')).toBeVisible()
      await expect(form.getByLabel('Email')).toHaveValue(user.email)
      await expectAccessible(page)

      await page.getByRole('button', { name: 'Create an account' }).click()
      await expectAccessible(page)
      // signUp starts from the sign-in screen.
      await page.getByRole('button', { name: 'Sign in' }).click()

      await signUp(page, user)
      await expectAccessible(page)
      await verifyEmail(page, user)

      const slides = page.getByRole('dialog')
      await expect(slides).toBeFocused()
      for (let slide = 1; slide < 4; slide++) {
        await expectAccessible(page)
        await slides.getByRole('button', { name: 'Next' }).click()
      }
      await expectAccessible(page)

      await slides.getByRole('button', { name: 'Show me around' }).click()
      await expect(page.getByRole('dialog', { name: 'Tour step 1 of 5' })).toBeVisible()
      await expectAccessible(page)
      // Step 4 shows Buddy, also on a phone.
      for (let step = 1; step < 4; step++) await page.getByRole('button', { name: 'Next', exact: true }).click()
      await expect(page.getByRole('textbox', { name: 'Message Buddy' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toBeHidden()
      await expectAccessible(page)

      if (width < 760) {
        const views = page.getByRole('group', { name: 'Setup view' })
        await views.getByRole('button', { name: 'Buddy' }).click()
        await expect(page.getByRole('textbox', { name: 'Message Buddy' })).toBeVisible()
        await expectAccessible(page)
        await views.getByRole('button', { name: 'Schedule' }).click()
        await expect(page.getByRole('tab', { name: 'Weekend' })).toBeVisible()
      }

      await page.getByRole('button', { name: 'Ready to roll' }).click()
      await expect(page).toHaveURL(/#\/today/)
    })
  }
}
