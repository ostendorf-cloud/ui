// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'
import { waitForScripts } from './playground.ts'
import axe from 'axe-core'
import english from '../app/settings/en-US.json' with { type: 'json' }
import german from '../app/settings/de-DE.json' with { type: 'json' }

export async function checkSettings(page: Page, origin: string) {
  expect(Object.keys(german).sort()).toEqual(Object.keys(english).sort())
  const main = page.getByRole('main')
  const nav = main.locator('[data-layout-settings-tabs]')
  const links = nav.getByRole('link')
  const current = nav.locator('[aria-current=page]')
  const open = async (query: string) => {
    await waitForScripts(page)
    await page.goto(origin + '/settings' + query, { waitUntil: 'networkidle' })
    await expect(main.locator('h1')).toHaveCount(1)
  }
  const controls = page.getByText('Demo controls')
  const button = (name: string) => main.getByRole('button', { name, exact: true })
  const general = nav.getByText('General', { exact: true })
  const data = nav.getByText('Data', { exact: true })
  const reason = page.locator('#delete input')
  await expect(links).toHaveText(['General', 'Data'])
  await expect(main.locator('h2')).toHaveText(['Account', 'Appearance', 'Notifications'])
  await expect(page.locator('#delete')).toHaveCount(0)
  await open('?groups=1')
  await expect(nav).toHaveCount(0)
  await controls.click()
  const state = page.getByLabel('Page state')
  await state.selectOption('loading')
  await expect(main.getByRole('status')).toHaveText(english.loading)
  await state.selectOption('empty')
  await expect(main.getByText(english.empty)).toBeVisible()
  await state.selectOption('error')
  await button(english.retry).click()
  await expect(main.getByRole('switch')).toBeVisible()
  const lines = page.locator('#account p')
  const details = page.getByLabel('Account details')
  const source = 'These details come from the sign-in provider.'
  await expect(lines).toHaveText(['Robin Example', 'robin@example.com'])
  await details.selectOption('name')
  await expect(lines).toHaveText([source, 'Robin Example'])
  await details.selectOption('none')
  await expect(lines).toHaveText([source])

  for (const query of ['?tab=no', '?tab=data&tab=data#missing', '?tab=data#account']) {
    await open(query)
    await expect(current).toHaveText('General')
  }
  await open('?tab=data#missing')
  await expect(current).toHaveText('Data')
  await open('?groups=10&return=keep&tab=general#delete')
  await expect(links).toHaveText([
    'General',
    'Workspace',
    'Team',
    'Billing',
    'Mail',
    'Security',
    'Integrations',
    'Activity',
    'AI',
    'Data',
  ])
  await expect(current).toHaveText('Data')
  await expect(main.locator('h2')).toHaveText([english.export, english.delete])
  await expect(page.locator('#models')).toHaveCount(0)
  await expect(general).toHaveAttribute('href', '/settings?groups=10&return=keep&tab=general')
  await expect(main.getByRole('link', { name: 'Link to Delete account' })).toHaveAttribute(
    'href',
    '/settings?groups=10&return=keep&tab=data#delete',
  )
  await page.reload()
  await expect(page.locator('#delete')).toBeFocused()
  await reason.fill('draft')
  await general.focus()
  await page.keyboard.press('Tab')
  await expect(links.nth(1)).toBeFocused()
  await expect(links.nth(1)).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(current).toHaveText('Workspace')
  expect(
    await current.evaluate((link) => getComputedStyle(link, '::after').borderBottomWidth),
  ).toBe('2px')
  await expect(links.nth(1)).toBeFocused()
  expect(new URL(page.url()).hash).toBe('')
  await reason.evaluate((el) => (el as HTMLElement).focus())
  await expect(reason).not.toBeFocused()
  await page.goBack()
  await expect(reason).toHaveValue('draft')
  await page.goForward()
  await expect(current).toHaveText('Workspace')
  await data.click()
  await expect(reason).toHaveValue('draft')
  await button(english.review).click()
  const ids = await page.locator('[id]').evaluateAll((nodes) => nodes.map((el) => el.id))
  expect(new Set(ids).size).toBe(ids.length)
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(button(english.review)).toBeFocused()
  await expect(main.getByText('Demo account deleted.')).toHaveCount(0)
  await button(english.review).click()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await data.click()
  await controls.click()
  await page.getByLabel('Fail requests').check()
  await button('Export CSV').click()
  await expect(button('Export CSV')).toBeDisabled()
  await expect(main.getByRole('alert')).toBeVisible()
  await expect(reason).toHaveValue('draft')
  await page.getByLabel('Fail requests').uncheck()
  await button('Export ZIP').click()
  await expect(main.getByText('Export ready.')).toBeVisible()
  await button(english.review).click()
  await page.getByRole('dialog').getByRole('button', { name: english.delete }).click()
  await expect(button(english.review)).toBeDisabled()
  await expect(main.getByText('Demo account deleted.')).toBeVisible()
  await page.getByLabel('Allow data').uncheck()
  await expect(page.locator('#delete')).toHaveCount(0)
  await expect(current).toHaveText('General')
  const toggle = main.getByRole('switch', { name: english.browser })
  for (const value of ['denied', 'unsupported'] as const) {
    await page.getByLabel('Permission').selectOption(value)
    await expect(toggle).toBeDisabled()
    await expect(main.getByText(english[value])).toBeVisible()
  }
  await page.getByLabel('Permission').selectOption('granted')
  await toggle.click()
  await expect(toggle).toBeDisabled()
  await expect(toggle).toBeChecked()
  await expect(main.getByText(english.success)).toBeVisible()
  await button('Language English').click()
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
  await expect(main.locator('h1')).toHaveText(german.title)
  await expect(page.getByRole('menu')).toHaveCount(0)
  for (const value of ['dark', 'light', 'system'] as const) {
    await main.getByRole('button', { name: new RegExp('^' + german.theme + ' ') }).press('Enter')
    await page.getByRole('menuitemradio', { name: german[value] }).press('Enter')
    await expect(page.locator('html')).toHaveAttribute('data-theme-preference', value)
  }
  await open('?delay=yes&tab=general#delete')
  await expect(current).toHaveText('General')
  const delay = page.getByLabel('Delay deletion card')
  // A scripted click is no user interaction, as with a card that arrives with a response.
  const arrive = () => delay.evaluate((el) => (el as HTMLInputElement).click())
  await arrive()
  await expect(page.locator('#delete')).toBeFocused()
  await expect(page.locator('#delete')).toBeInViewport()
  await open('?delay=yes&tab=general&visit=2#delete')
  await expect(current).toHaveText('General')
  await controls.click()
  await arrive()
  await expect(current).toHaveText('Data')
  await expect(controls).toBeFocused()

  // A card link into a group that was visited before and is hidden now.
  await open('?groups=10&tab=team')
  const team = page.locator('#team-options')
  await team.getByRole('link', { name: 'Link to Team' }).click()
  await expect(team).toBeFocused()
  await general.click()
  await expect(general).toBeFocused()
  await expect(team).toBeHidden()
  await page.goBack()
  await expect(current).toHaveText('Team')
  await expect(team).toBeFocused()
  await expect(team).toBeInViewport()

  await open('?groups=10&tab=security')
  const account = main.getByRole('region', { name: 'Account', exact: true })
  const dialog = account.getByRole('form', { name: 'Create account' })
  await general.click()
  await links.nth(5).click()
  await account.getByRole('button', { name: 'Create account' }).click()
  await dialog.getByLabel('Email', { exact: true }).fill('reader@example.com')
  await dialog.getByLabel('New password').fill('demo-password')
  await page.goBack()
  await expect(current).toHaveText('General')
  await expect(dialog).toHaveCount(0)
  await page.goForward()
  await expect(dialog.getByLabel('New password')).toHaveValue('')
  await dialog.getByLabel('Email', { exact: true }).fill('reader@example.com')
  await dialog.getByLabel('New password').fill('demo-password')
  await dialog.getByRole('button', { name: 'Create account' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(account.getByRole('button', { name: 'Profile', exact: true })).toHaveCount(0)
  await page.goBack()
  await expect(current).toHaveText('General')

  await page.setViewportSize({ width: 390, height: 800 })
  await open('?deletion=general&groups=10')
  await expect(main.getByRole('heading', { name: english.account, exact: true })).toBeVisible()
  await expect(button('Profile')).toHaveCount(0)
  await expect(button('Sign out')).toHaveCount(0)
  const language = button('Language English')
  await expect(page.getByRole('button', { name: /^(?:Account )?Language(?: |$)/i })).toHaveCount(1)
  await expect(page.getByRole('button', { name: /^Theme(?: |$)/ })).toHaveCount(1)
  const removePasskey = main.getByRole('button', { name: 'Remove passkey · Passkey 1' })
  await removePasskey.press('Enter')
  const removeDialog = page.getByRole('dialog', { name: 'Remove passkey' })
  await expect(removeDialog).toHaveAccessibleDescription('Passkey 1')
  await page.keyboard.press('Escape')
  await expect(removePasskey).toBeFocused()
  const unlink = main.getByRole('button', {
    name: 'Unlink provider · Example ID · reader@example.com',
  })
  await unlink.press('Enter')
  const unlinkDialog = page.getByRole('dialog', { name: 'Unlink provider' })
  await expect(unlinkDialog).toHaveAccessibleDescription('Example ID · reader@example.com')
  await page.keyboard.press('Escape')
  await expect(unlink).toBeFocused()
  await language.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const row = nav.locator('ul')
  const hideTab = () => row.evaluate((el) => (el.scrollLeft = el.scrollWidth))
  const position = () => page.evaluate(() => scrollY)
  const checkPosition = async (before: number) => {
    expect(Math.abs((await position()) - before)).toBeLessThan(50)
    const tab = (await current.boundingBox())!
    const strip = (await row.boundingBox())!
    expect(tab.x).toBeGreaterThanOrEqual(strip.x)
    expect(tab.x + tab.width).toBeLessThanOrEqual(strip.x + strip.width)
  }
  await expect(row).not.toBeInViewport()
  await hideTab()
  const beforeLanguage = await position()
  await language.press('Enter')
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).press('Enter')
  await expect(main.locator('h1')).toHaveText(german.title)
  await expect(page.getByRole('menu')).toHaveCount(0)
  await checkPosition(beforeLanguage)

  await hideTab()
  const beforePermission = await position()
  await page.getByLabel('Allow data').evaluate((el) => (el as HTMLInputElement).click())
  await expect(links).toHaveCount(9)
  await checkPosition(beforePermission)

  await open('?deletion=general#delete')
  await expect(current).toHaveText('General')
  await expect(page.locator('#notes ~ #delete')).toHaveCount(1)
  await button('Delete account').click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 360, height: 720 })
  await open('?groups=10#notifications')
  await expect(page.locator('#notifications')).toBeFocused()
  const expand = page.getByLabel('Expand account')
  await expand.evaluate((el) => (el as HTMLInputElement).click())
  await expect
    .poll(() => page.locator('#account').evaluate((el) => el.clientHeight))
    .toBeGreaterThan(720)
  await expect(page.locator('#notifications')).toBeInViewport()
  await page.keyboard.press('Home')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expand.evaluate((el) => (el as HTMLInputElement).click())
  await expect
    .poll(() => page.locator('#account').evaluate((el) => el.clientHeight))
    .toBeLessThan(720)
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  expect(await page.evaluate(() => scrollY)).toBe(0)
  expect(await links.evaluateAll((items) => items.every((el) => el.clientHeight >= 44))).toBe(true)
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  for (const tab of ['general', 'workspace', 'ai', 'data']) {
    await open('?groups=10&lang=de-DE&tab=' + tab)
    await expect(links).toHaveCount(10)
    expect(
      await links.evaluateAll(
        (items) => new Set(items.map((item) => item.getBoundingClientRect().top)).size,
      ),
    ).toBe(1)
    await expect(current).toBeInViewport({ ratio: 1 })
    await page.addScriptTag({ content: axe.source })
    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme })
      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`))
      const issues = await page.evaluate(async () => {
        // Colors fade after a theme change. Measure the final ones.
        await Promise.allSettled(document.getAnimations().map((item) => item.finished))
        return (await window.axe.run()).violations.map((v) => [
          v.id,
          v.nodes.map((n) => [n.target, n.failureSummary]),
        ])
      })
      expect(issues).toEqual([])
    }
  }
}
