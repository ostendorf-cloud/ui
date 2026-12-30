// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'
import { checkAccountPlacement } from './layout.mjs'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import axe from 'axe-core'

export async function checkAccountPage(page: Page, origin: string) {
  const size = page.viewportSize()!
  const account = origin + '/account'
  const edit = page.getByRole('button', { name: 'Edit profile' })
  const panel = page.getByRole('dialog', { name: 'Edit profile' })
  await expect(edit).toBeVisible()
  await checkAccountPlacement(page)
  await page.addScriptTag({ content: axe.source })
  expect(
    await page.evaluate(async () =>
      (await window.axe.run()).violations.map(({ id, nodes }) => [
        id,
        nodes.map(({ target }) => target),
      ]),
    ),
  ).toEqual([])
  await edit.press('Enter')
  await expect(page).toHaveURL(account + '?panel=profile')
  await expect(panel).toBeVisible()
  await checkAccountPlacement(page)
  await page.keyboard.press('Escape')
  await expect(edit).toBeFocused()
  await page.goForward()
  await expect(panel).toBeVisible()

  await page.goto(origin + '/profile?panel=profile&keep=1#heading')
  await expect(page).toHaveURL(account + '?panel=profile&keep=1#heading')
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(account + '?keep=1#heading')

  const devices = page.getByRole('heading', { name: 'Signed-in devices' })
  await expect(devices).toBeVisible()
  await expect(page.getByText('Current session')).toBeVisible()
  await page.getByRole('button', { name: 'Load more sessions' }).click()
  const retry = page.getByRole('button', { name: 'Retry loading sessions' })
  await expect(retry).toBeVisible()
  await expect(page.getByText('Current session')).toHaveCount(1)
  await retry.click()
  await expect(retry).toBeHidden()
  const sessions = page.getByRole('region', { name: 'Active sessions' }).getByRole('listitem')
  await expect(sessions).toHaveCount(2)
  await expect(page.getByText('Current session')).toHaveCount(1)

  await page.goto(account + '?capabilities=profile&panel=api-keys')
  await expect(edit).toBeVisible()
  for (const name of ['Sign-in', 'Signed-in devices', 'Language and appearance', 'Access and data'])
    await expect(page.getByRole('heading', { name, exact: true })).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.goto(account)
  const menu = page.getByRole('button', { name: 'Ada Example' })
  await menu.press('Enter')
  await expect(page.getByRole('menuitem')).toHaveText(['Your account', 'Settings', 'Sign out'])
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Notifications' })).toBeVisible()
  await expect(page.getByText('Hidden example')).toHaveCount(0)
  await checkAccountPlacement(page)
  await page.getByRole('main').evaluate((main) => {
    const misplaced = document.createElement('div')
    misplaced.dataset.uiAccountPart = 'profile editor'
    main.append(misplaced)
  })
  await expect(checkAccountPlacement(page)).rejects.toThrow(
    'account parts outside Your account: profile editor',
  )

  await page.goBack()
  await expect(page).toHaveURL(account)
  await expect(edit).toBeVisible()
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })

  const screenshots = process.env.UI_ACCOUNT_SCREENSHOTS
  if (screenshots) {
    await mkdir(screenshots, { recursive: true })
    for (const [view, width] of [
      ['desktop', 1440],
      ['phone', 390],
    ] as const) {
      await page.setViewportSize({ width, height: 1000 })
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
        await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
        await expect(page.getByText('Current session')).toBeVisible()
        await page.screenshot({
          animations: 'disabled',
          path: join(screenshots, `account-${view}-${colorScheme}.png`),
          fullPage: true,
        })
        if (view === 'desktop') {
          await menu.press('Enter')
          await page.screenshot({
            animations: 'disabled',
            path: join(screenshots, `account-menu-${colorScheme}.png`),
          })
        } else {
          await page.getByRole('button', { name: 'Toggle navigation' }).press('Enter')
          await expect(navigation).toBeVisible()
          await page.screenshot({
            animations: 'disabled',
            path: join(screenshots, `account-navigation-${colorScheme}.png`),
          })
        }
        await page.keyboard.press('Escape')
        await expect(page.getByRole(view === 'desktop' ? 'menu' : 'dialog')).toHaveCount(0)
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 900 })
  await expect(navigation).toHaveCount(0)
  await page.getByRole('button', { name: 'Toggle navigation' }).press('Enter')
  const library = navigation.getByRole('group', { name: 'Library' })
  await expect(library).toBeVisible()
  await library.getByRole('link', { name: 'App parts' }).click()
  await expect(page).toHaveURL(origin + '/app-parts')
  await expect(navigation).toHaveCount(0)
  await page.setViewportSize(size)
  await page.emulateMedia({ colorScheme: null, reducedMotion: null })
}
