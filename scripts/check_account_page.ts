// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'
import { checkAccountPlacement } from './layout.mjs'
import { waitForScripts } from './playground.ts'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { compileStyle, parse } from 'vue/compiler-sfc'
import axe from 'axe-core'

const appearanceFile = 'app/components/custom/CustomAccountAppearance.vue'
const appearanceStyle = parse(
  readFileSync(new URL('../' + appearanceFile, import.meta.url), 'utf8'),
).descriptor.styles[0]!.content

// The minifier wraps selector lists in :is() for older browsers, which raises their specificity.
// Apps in development get the styles as written, so the rows must not depend on the built form.
async function useUnminifiedAppearance(page: Page) {
  const id = await page.locator('.account-appearance').evaluate((element) => {
    const scope = element.getAttributeNames().find((name) => name.startsWith('data-v-'))!
    const remove = (parent: CSSStyleSheet | CSSGroupingRule) => {
      for (let index = parent.cssRules.length - 1; index >= 0; index--) {
        const rule = parent.cssRules[index]!
        if (rule instanceof CSSStyleRule && rule.selectorText.includes(scope))
          parent.deleteRule(index)
        else if (rule instanceof CSSGroupingRule) remove(rule)
      }
    }
    for (const sheet of document.styleSheets) remove(sheet)
    return scope
  })
  const { code, errors } = compileStyle({
    source: appearanceStyle,
    filename: appearanceFile,
    id,
    scoped: true,
  })
  expect(errors).toEqual([])
  await page.addStyleTag({ content: code })
}

// Every control stays inside its card on a phone at twice the text size, in both languages.
async function checkLargeText(page: Page, open: (url: string) => Promise<void>, account: string) {
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 360, height: 740 })
  for (const query of ['', '?appearance=tiles', '?appearance=wrapped-switch']) {
    await open(account + query)
    await expect(page.locator('[data-ui-account-page] time').first()).toBeVisible()
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    for (const language of ['English', 'Deutsch']) {
      if (language === 'Deutsch') {
        await page.locator('[data-ui-account-part="language"]').press('Enter')
        await page.getByRole('menuitemradio', { name: language }).press('Enter')
        await expect(page.getByRole('menu')).toHaveCount(0)
      }
      await expect(page.locator('[data-ui-account-part="language"]')).toContainText(language)
      const faults = await page.evaluate(() => {
        const root = document.documentElement
        const outside = [
          ...document.querySelectorAll(
            '[data-ui-account-page] [data-slot="card"] :is(button, time, [role="group"])',
          ),
        ].filter((element) => {
          const box = element.getBoundingClientRect()
          const card = element.closest('[data-slot="card"]')!.getBoundingClientRect()
          const text = document.createRange()
          text.selectNodeContents(element)
          return [box, text.getBoundingClientRect()].some(
            ({ left, right }) => left < card.left || right > card.right,
          )
        })
        return [
          ...(root.scrollWidth > root.clientWidth
            ? [`page ${root.scrollWidth - root.clientWidth}px too wide`]
            : []),
          ...outside.map((element) => 'outside its card: ' + element.textContent!.trim()),
        ]
      })
      expect(faults, `${language} ${query}`).toEqual([])
    }
  }
  await page.setViewportSize(size)
}

export async function checkAccountPage(page: Page, origin: string) {
  const size = page.viewportSize()!
  const account = origin + '/account'
  const open = async (url: string) => {
    await waitForScripts(page)
    await page.goto(url)
  }
  const edit = page.getByRole('button', { name: 'Edit profile' })
  const panel = page.getByRole('dialog', { name: 'Edit profile' })
  await expect(edit).toBeVisible()
  await expect(page.getByText('Current session')).toBeVisible()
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
  await page.keyboard.press('Escape')
  const secondFactor = page.getByRole('switch', { name: 'Second factor' })
  await secondFactor.press('Space')
  await expect(page.getByRole('dialog', { name: 'Second factor' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(secondFactor).toBeFocused()
  await expect(secondFactor).not.toBeChecked()
  const themeChoices = page.locator('[data-ui-account-part="appearance"]')
  await themeChoices.getByText('Dark', { exact: true }).press('Enter')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await themeChoices.getByText('System', { exact: true }).press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-theme-preference', 'system')

  // Rows an app writes itself get the same tile and the same three choices as the page's own rows.
  const appearanceCard = page
    .locator('[data-slot="card"]')
    .filter({ has: page.getByRole('heading', { name: 'Language and appearance' }) })
  const tiles = appearanceCard.locator('[data-layout-mark]')
  for (const query of ['?factor=on', '?appearance=tiles']) {
    await open(account + query)
    await expect(tiles).toHaveCount(2)
    await expect(appearanceCard.locator('.bg-muted.size-9:visible')).toHaveCount(0)
    await expect(themeChoices.getByRole('button')).toHaveText(['Light', 'Dark', 'System'])
    await expect(page.getByText('Current session')).toBeVisible()
    await expect(secondFactor).toHaveCSS('width', '38px')
    const track = await secondFactor.evaluate((element) => {
      const probe = document.createElement('span')
      const on = element.getAttribute('aria-checked') === 'true'
      probe.style.backgroundColor = on ? 'var(--primary)' : 'var(--input)'
      document.body.append(probe)
      const colors = [element, probe].map((item) => getComputedStyle(item).backgroundColor)
      probe.remove()
      return colors
    })
    expect(track[0]).toBe(track[1])
    await page.setViewportSize({ width: 390, height: 900 })
    const boxes = await page
      .locator('[data-ui-account-page] [data-layout-mark]')
      .evaluateAll((marks) =>
        marks.map((mark) => {
          const { left, width, height } = mark.getBoundingClientRect()
          return [left, width, height]
        }),
      )
    expect(boxes.length).toBe(10)
    for (const box of boxes) expect(box).toEqual([boxes[0]![0], 36, 36])
    await page.setViewportSize(size)
  }
  await expect(secondFactor).not.toBeChecked()

  for (const query of ['', '?appearance=tiles', '?appearance=wrapped-switch']) {
    await open(account + query)
    await expect(tiles).toHaveCount(2)
    await useUnminifiedAppearance(page)
    await expect(appearanceCard.locator('[data-account-language]')).toHaveCSS('display', 'contents')
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const lefts = await tiles.evaluateAll((marks) =>
        marks.map((mark) => mark.getBoundingClientRect().left),
      )
      expect(lefts).toEqual([lefts[0], lefts[0]])
    }
  }
  await page.setViewportSize(size)

  for (const variant of ['wrapped-switch', 'missing-divider']) {
    await open(account + '?appearance=' + variant)
    const language = appearanceCard.getByRole('button', { name: 'Language' })
    const rows = appearanceCard.locator('[data-layout-settings-row]')
    await expect(rows).toHaveCount(2)
    await expect(tiles).toHaveCount(2)
    const divider = await rows.evaluateAll(([first, second]) => [
      parseFloat(getComputedStyle(first!).borderBottomWidth),
      parseFloat(getComputedStyle(second!).borderTopWidth),
    ])
    expect(divider).toEqual(variant === 'wrapped-switch' ? [1, 0] : [0, 1])
    await expect(language.locator('svg')).toHaveCount(1)
    expect(await language.evaluate((button) => getComputedStyle(button, '::after').content)).toBe(
      'none',
    )
    await expect(tiles.first()).toHaveCSS('border-top-width', '0px')
    expect(await tiles.first().evaluate((tile) => getComputedStyle(tile, '::after').content)).toBe(
      'none',
    )
    const colors = await tiles.first().evaluate((tile) => {
      const probe = document.createElement('span')
      probe.style.backgroundColor = 'var(--mark-amber-soft)'
      document.body.append(probe)
      const colors = [tile, probe].map((element) => getComputedStyle(element).backgroundColor)
      probe.remove()
      return colors
    })
    expect(colors[0]).toBe(colors[1])
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const boxes = await tiles.evaluateAll((marks) =>
        marks.map((mark) => {
          const { left, width, height } = mark.getBoundingClientRect()
          return [left, width, height]
        }),
      )
      expect(boxes).toEqual([
        [boxes[0]![0], 36, 36],
        [boxes[0]![0], 36, 36],
      ])
    }
    await language.press('Enter')
    await expect(page.getByRole('menuitemradio', { name: 'Deutsch' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(language).toBeFocused()
  }
  await page.setViewportSize(size)

  await checkLargeText(page, open, account)

  await open(origin + '/profile?panel=profile&keep=1#heading')
  await expect(page).toHaveURL(account + '?panel=profile&keep=1#heading')
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(account + '?keep=1#heading')
  await open(account + '?devices=demo')

  const devices = page.getByRole('heading', { name: 'Signed-in devices' })
  const others = page.getByRole('button', { name: 'Sign out all other devices' })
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

  await expect(others).toBeVisible()
  await others.press('Enter')
  await page.keyboard.press('Enter')
  await expect(sessions).toHaveCount(1)
  await expect(page.getByText('Current session')).toBeVisible()
  await expect(edit).toBeVisible()
  await expect(page.getByRole('button', { name: 'Load more sessions' })).toHaveCount(0)
  await expect(page.getByText('POST sessions/logout-others', { exact: true })).toHaveCount(1)
  await expect(page.getByText('POST sessions/logout-all', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Logout completions 0')).toBeAttached()

  await open(account + '?devices=retry')
  await expect(page.getByText('Current session')).toBeVisible()
  const cookie = await page.evaluate(() => document.cookie)
  await others.press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Could not end sessions. Try again.')
  await expect(others).toBeFocused()
  const more = page.getByRole('button', { name: 'Load more sessions' })
  await more.click()
  await retry.click()
  await expect(sessions).toHaveCount(2)
  await more.click()
  await others.press('Enter')
  await expect(others).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toHaveText('Could not load sessions.')
  await expect(sessions).toHaveCount(0)
  await retry.press('Enter')
  await expect(page.getByText('Current session')).toBeVisible()
  await expect(page.getByText('Third page returned')).toBeAttached()
  await expect(sessions).toHaveCount(1)
  await expect(more).toHaveCount(0)
  await expect(edit).toBeVisible()
  expect(await page.evaluate(() => document.cookie)).toBe(cookie)
  await expect(page.getByText('POST sessions/logout-others', { exact: true })).toHaveCount(2)
  await expect(page.getByText('POST sessions/logout-all', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Logout completions 0')).toBeAttached()

  await open(account + '?capabilities=profile&panel=api-keys')
  await expect(edit).toBeVisible()
  for (const name of ['Sign-in', 'Signed-in devices', 'Language and appearance', 'Access and data'])
    await expect(page.getByRole('heading', { name, exact: true })).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const send = panel.getByRole('button', { name: 'Send confirmation email' })
  await edit.click()
  await expect(panel).toBeVisible()
  await expect(send).toHaveCount(0)

  await open(account + '?mail=rejected')
  await edit.click()
  await send.click()
  const status = panel.getByRole('status')
  await expect(status).toHaveText('Request failed. Try again.')
  const nameInput = panel.getByLabel('Display name')
  const save = panel.getByRole('button', { name: 'Save name' }).first()
  await nameInput.fill('Ada Demo')
  await save.click()
  await expect(status).toHaveText('Request succeeded.')
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('main').getByText('Ada Demo', { exact: true })).toBeVisible()

  await open(account + '?capabilities=example')
  await expect(others).toHaveCount(0)
  const appearance = page.getByRole('heading', { name: 'Language and appearance' })
  await expect(devices).toBeVisible()
  await expect(appearance).toBeVisible()
  const toggle = page.getByRole('button', { name: 'Toggle sections' })
  await toggle.click()
  await expect(devices).toHaveCount(0)
  await expect(appearance).toHaveCount(0)
  await toggle.click()
  await expect(devices).toBeVisible()
  await expect(appearance).toBeVisible()
  await checkAccountPlacement(page)

  const pictures = page.locator('img[src^="data:image/jpeg"]')
  await expect(pictures).toHaveCount(2)
  await edit.click()
  await send.click()
  await expect(status).toHaveText('Request succeeded.')
  await nameInput.fill('Ada Demo')
  await save.click()
  await expect(status).toContainText('100')
  await expect(nameInput).toHaveValue('Ada Demo')
  await save.click()
  await expect(nameInput).toHaveAttribute('aria-invalid', 'false')
  await panel.getByRole('button', { name: 'Remove picture' }).click()
  await expect(pictures).toHaveCount(0)
  const png = await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]!)
  await panel.locator('input[type=file]').setInputFiles({
    name: 'profile.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  })
  await panel.getByRole('button', { name: 'Save picture' }).click()
  await expect(panel.getByRole('button', { name: 'Remove picture' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(pictures).toHaveCount(2)

  await page.getByRole('button', { name: 'Passkeys' }).click()
  const dialog = page.getByRole('dialog')
  const unnamed = dialog.getByRole('button', { name: /Remove passkey Passkey 1 · Added .*2031/ })
  const named = dialog.getByRole('button', { name: /Remove passkey Laptop · Added .*2031/ })
  await expect(unnamed).toBeVisible()
  await expect(dialog).not.toContainText(/AQID|BAUG/)
  await named.click()
  await dialog.getByRole('button', { name: 'Remove passkey', exact: true }).click()
  await expect(unnamed).toBeVisible()
  await expect(named).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Linked sign-ins' }).click()
  const unlink = (name: RegExp) => dialog.getByRole('button', { name })
  const first = unlink(
    /^Unlink provider Example ID · reader@example.com · Sign-in 1 · Linked .*2031$/,
  )
  const second = unlink(
    /^Unlink provider Example ID · reader@example.com · Sign-in 2 · Linked .*2031$/,
  )
  const third = unlink(
    /^Unlink provider Example ID · reader@example.com · Sign-in 3 · Linked .*2030$/,
  )
  await expect(first).toBeVisible()
  await expect(second).toBeVisible()
  await expect(third).toBeVisible()
  await expect(dialog).not.toContainText(/sample|unsafe|missing/)
  const chosenLabel = (await second.innerText()).replace(/^Unlink provider\s+/, '')
  await second.click()
  await expect(dialog.getByText(chosenLabel, { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: 'Unlink provider', exact: true }).click()
  await expect(first).toBeVisible()
  await expect(second).toHaveCount(0)
  await expect(third).toHaveCount(0)
  await expect(
    unlink(/^Unlink provider Example ID · reader@example.com · Sign-in 2 · Linked .*2030$/),
  ).toBeVisible()
  await expect(dialog.getByRole('link', { name: 'Manage Example ID account' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'API keys' }).click()
  await expect(
    dialog.getByRole('button', { name: 'Revoke key Reports · read', exact: true }),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  for (const part of ['language', 'appearance']) {
    await page
      .locator(`[data-ui-account-part="${part}"]`)
      .evaluate((control) => document.querySelector('main')!.append(control))
  }
  await expect(checkAccountPlacement(page)).rejects.toThrow(
    'account parts outside Your account: language, appearance',
  )

  const menu = page.getByRole('button', { name: 'Ada Example' })
  await open(account + '?menu=descriptions')
  await menu.press('Enter')
  const accountItem = page.getByRole('menuitem', { name: 'Your account', exact: true })
  const settingsItem = page.getByRole('menuitem', { name: 'Settings', exact: true })
  await expect(accountItem).toBeFocused()
  await expect(accountItem).toHaveAccessibleDescription('Profile, sign-in, devices, data')
  await page.keyboard.press('ArrowDown')
  await expect(settingsItem).toBeFocused()
  await expect(settingsItem).toHaveAccessibleDescription('AI, notifications, app options')
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()

  await open(account)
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

        await page.setViewportSize({ width: view === 'phone' ? 320 : width, height: 1000 })
        await open(account + '?devices=demo')
        await expect(page.getByText('Current session')).toBeVisible()
        await expect(others).toBeVisible()
        await others.press('Shift+Tab')
        await page.keyboard.press('Tab')
        await expect(others).toBeFocused()
        await expect(page.locator(':focus-visible')).toHaveText('Sign out all other devices')
        await page
          .locator('[data-slot="card"]')
          .filter({ has: devices })
          .screenshot({
            animations: 'disabled',
            path: join(screenshots, `account-devices-${view}-${colorScheme}.png`),
          })
        await page.setViewportSize({ width, height: 1000 })
        await open(account)
        await expect(edit).toBeVisible()
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 900 })
  // CSS can hide the desktop sidebar before Vue switches to the mobile sidebar.
  await expect(page.locator('[data-slot="sidebar"][data-state]')).toHaveCount(0)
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
