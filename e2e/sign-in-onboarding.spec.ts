import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { newTestUser, signUp, verifyEmail } from './helpers.ts'

/** F041, F045: sign-in, sign-up and the three-step setup screen pass WCAG 2.2 AA. */

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/** Inert parts can't take focus, whatever their markup says. */
async function expectOutOfReach(control: Locator) {
  await control.focus()
  await expect(control).not.toBeFocused()
}

async function expectAccessible(page: Page) {
  // With reduced motion an inherited colour still crosses one near-instant transition per level: wait for the last.
  await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== 'running'))
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze()
  expect(results.violations).toEqual([])
}

test('the sign-in screens and the setup steps fit 320px without sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const expectNoSidewaysScroll = () => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const user = newTestUser()

  await page.goto('#/auth')
  await expectNoSidewaysScroll()
  await page.getByRole('button', { name: 'Create an account' }).click()
  await expectNoSidewaysScroll()
  await page.getByRole('button', { name: 'Sign in' }).click()
  await signUp(page, user)
  await expectNoSidewaysScroll()

  await verifyEmail(page, user)
  const next = page.getByRole('button', { name: 'Next' })
  await expectNoSidewaysScroll()
  await next.click()
  await expectNoSidewaysScroll()
  await next.click()
  await expectNoSidewaysScroll()
  await page.getByRole('button', { name: 'Got it' }).click()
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

      const isPhone = width < 760
      const steps = page.getByRole('region', { name: 'Getting started' })
      const next = steps.getByRole('button', { name: 'Next' })
      const message = page.getByRole('textbox', { name: 'Message Buddy' })
      const more = page.getByRole('button', { name: 'More', exact: true })
      const firstTask = page.getByRole('button', { name: /Add your first task/ })
      const views = page.getByRole('group', { name: 'Setup view' })
      const focused = page.locator(':focus')

      // Step 1: the board is in use; Buddy (wide) or the bottom row (phone) is not.
      await expect(steps).toContainText('Set up your daily routine')
      await expect(firstTask).toBeVisible()
      await expectAccessible(page)
      if (isPhone) {
        await expectOutOfReach(more)
        await expectOutOfReach(views.getByRole('button', { name: 'Buddy' }))
      } else {
        await expectOutOfReach(message)
      }
      await firstTask.click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByRole('textbox', { name: 'Start time' })).toHaveValue('07:00')
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()

      // Step 2: Buddy is in use.
      await next.click()
      await expect(focused).toContainText('Do everything with Buddy support')
      await expect(page.getByRole('button', { name: 'I wake up at 7:00 and work 9 to 5' })).toBeVisible()
      await message.focus()
      await expect(message).toBeFocused()
      if (!isPhone) await expectOutOfReach(firstTask)
      await expectAccessible(page)

      // Step 3: everything is in use and there is no Next.
      await next.click()
      await expect(focused).toContainText("See how it's going")
      await expect(next).toHaveCount(0)
      await expectAccessible(page)

      if (isPhone) {
        await views.getByRole('button', { name: 'Buddy' }).click()
        await expect(message).toBeVisible()
        await expectAccessible(page)
        await views.getByRole('button', { name: 'Schedule' }).click()
        await expect(firstTask).toBeVisible()
      } else {
        await steps.getByRole('button', { name: /Set up your daily routine/ }).click()
        await expect(focused).toContainText('Set up your daily routine')
        await expectOutOfReach(message)
        await next.click()
        await next.click()
      }

      // "Got it" ends the guiding: the panel's steps stay as plain text, the phone's bar drops them.
      await steps.getByRole('button', { name: 'Got it' }).click()
      await expect(steps.getByRole('listitem')).toHaveCount(isPhone ? 0 : 3)
      await expect(steps.getByRole('listitem').getByRole('button')).toHaveCount(0)
      await expect(steps.locator('[aria-current]')).toHaveCount(0)
      const letsGo = page.getByRole('button', { name: "Let's go" })
      await expect(letsGo).toBeFocused()
      await expectAccessible(page)

      await letsGo.click()
      await expect(page).toHaveURL(/#\/today/)
    })
  }
}
