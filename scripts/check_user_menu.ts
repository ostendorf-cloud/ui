// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'
import { waitForScripts } from './playground.ts'
export async function checkUserMenu(page: Page) {
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 390, height: 800 })
  const demo = page.locator('#user-demo')
  const trigger = demo.getByRole('button', { name: /User menu Example/ })
  const key = (value: string) => page.keyboard.press(value)
  await trigger.focus()
  await key('Enter')
  await expect(page.getByRole('menuitem', { name: 'Settings' })).toHaveAttribute(
    'href',
    '/settings',
  )
  await key('Home')
  await key('ArrowRight')
  await expect(page.getByRole('menuitemradio', { name: 'English' })).toBeVisible()
  await key('Home')
  await key('Enter')
  await expect(trigger).toBeFocused()
  await expect(page.getByText('Chosen: en-US')).toBeVisible()
  const other = demo.getByRole('button', { name: 'User menu Reader' })
  await other.focus()
  await key('Enter')
  await expect(page.getByRole('menuitem', { name: 'Language' })).toHaveCount(0)
  await key('Home')
  await key('ArrowRight')
  await expect(page.getByRole('menuitemradio', { name: 'Dark' })).toBeVisible()
  await key('Home')
  await key('ArrowDown')
  await key('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-theme-preference', 'dark')
  expect(await page.evaluate(() => localStorage.getItem('ui-color-mode'))).toBe('dark')
  const controls = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Header controls', exact: true }) })
  await expect(controls.locator('.theme-icon-dark')).toBeVisible()
  await expect(other).toBeFocused()
  await key('Enter')
  await key('End')
  await key('Enter')
  await expect(demo.getByText('Signed out')).toBeVisible()
  for (const theme of ['dark', 'light']) {
    if (theme === 'light') {
      await page.evaluate(() => localStorage.removeItem('ui-color-mode'))
      await waitForScripts(page, 20_000)
      await page.reload({ waitUntil: 'networkidle' })
    }
    const choices = demo.locator('button:enabled').filter({ hasText: 'Continue with' })
    await expect(choices).toHaveCount(9)
    const heights = await choices.evaluateAll((buttons) =>
      buttons.map((el) => el.getBoundingClientRect().height),
    )
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(1)
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(40)
    for (const button of await choices.all()) {
      await expect(button).toHaveAccessibleName(await button.innerText())
    }
    expect(
      await demo
        .locator('button:enabled:has-text("Continue with") img:visible')
        .evaluateAll(
          (images) =>
            images.filter(
              (el) =>
                (el as HTMLImageElement).naturalWidth > 0 &&
                ['data:', location.origin].some((prefix) =>
                  (el as HTMLImageElement).src.startsWith(prefix),
                ),
            ).length,
        ),
    ).toBe(5)
    await expect(demo.locator('button:enabled .lucide-key-round')).toHaveCount(3)
  }
  const form = page.getByRole('form', { name: 'Sign-in example' })
  const result = form.getByRole('status')
  const passkey = form.getByRole('button', { name: 'Continue with passkey' }).first()
  await passkey.focus()
  await key('Enter')
  await expect(result).toHaveText('passkey / 0')
  await key('Tab')
  await expect(form.getByRole('button', { name: 'Continue with google' }).first()).toBeFocused()
  await key('Enter')
  await expect(result).toHaveText('0 / 0')
  await page.setViewportSize(size)
}
