import { expect, test } from '@playwright/test'
import { registerAndOnboard, trackAppConfig } from './helpers.ts'

/** F024: with Reflection switched off app-wide (the default), Today has no Plan/Reflection switch on any day. */
test('Today shows no Reflection switch for yesterday, today or tomorrow', async ({ page }) => {
  const config = trackAppConfig(page)
  await registerAndOnboard(page)
  test.skip(await config.reflectionEnabled(), 'Reflection is on (F024)')

  const reflectionSwitch = page.getByRole('button', { name: 'Reflection', exact: true })
  await expect(page.locator('.dr-canvas-card')).toBeVisible()
  await expect(reflectionSwitch).toHaveCount(0)
  // yesterday, back to today, tomorrow
  for (const label of ['Previous day', 'Next day', 'Next day']) {
    await page.getByRole('button', { name: label }).click()
    await expect(reflectionSwitch).toHaveCount(0)
  }
})
