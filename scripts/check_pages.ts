// SPDX-License-Identifier: Apache-2.0
import {
  checkAccountManagement,
  checkSettingsAccountManagement,
} from '../tests/account-management.ts'
import { checkUserMenu } from './check_user_menu.ts'
import { checkAccountPage } from './check_account_page.ts'
import { checkCustomPageFrames, checkPageFrames } from './check_page_frames.ts'
import { checkSettings } from './check_settings.ts'
import { origin, paths, serve } from './playground.ts'
import { checkSettingsLayout } from './check_settings_layout.ts'
import { checkAppParts } from './check_app_parts.ts'
import { checkAiSettings } from './check_ai_settings.ts'
import {
  checkInvitations,
  checkAccounts,
  checkMobile,
  checkMobilePrivacy,
  checkDeletion,
  checkMailHistory,
  checkProvider,
  checkProviderAddress,
  providerAddresses,
} from './check_accounts.ts'

// Opens every page of the built playground in Chromium, without a Content-Security-Policy. It fails
// on a console error, a page error, a failed request, a response of 400 or more, and on a page
// without exactly one h1 inside main. The pages are the .vue files under .playground/app/pages.
//
// Usage: node scripts/check_pages.ts [directory]
import { chromium, expect, type Page } from '@playwright/test'

async function checkSignInMethods(page: Page) {
  const methods = page.getByRole('button', {
    name: /^(Use passkey|Email me a sign-in link|Sign in with .+)$/,
  })
  await expect(methods).toHaveText([
    'Use passkey',
    'Email me a sign-in link',
    'Sign in with Apple',
    'Sign in with Google',
    'Sign in with Microsoft',
    'Sign in with Example ID',
  ])
  for (const [width, colorScheme] of [
    [390, 'light'],
    [1440, 'dark'],
  ] as const) {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ colorScheme })
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
    const styles = await methods.evaluateAll((items) =>
      items.map((item) => {
        const { width, height } = item.getBoundingClientRect()
        const { backgroundColor, border, color } = getComputedStyle(item)
        return { width, height, backgroundColor, border, color }
      }),
    )
    for (const style of styles) expect(style).toEqual(styles[0])
  }
  await methods.first().focus()
  await page.keyboard.press('Tab')
  const mail = methods.nth(1)
  await expect(mail).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    page
      .getByRole('form', { name: 'Email me a sign-in link' })
      .getByLabel('Email', { exact: true }),
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(mail).toBeFocused()
}

async function checkVersions(page: Page) {
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 320, height: 720 })
  await expect(page.locator('[data-blank] nav')).toHaveCount(0)
  for (const locale of ['en-US', 'de-DE']) {
    const footers = page.locator(`[data-versions][lang="${locale}"] footer`)
    const linked = footers.nth(0).getByRole('navigation').last()
    const plain = footers.nth(1).getByRole('navigation').last()
    await expect(linked.getByRole('listitem')).toHaveCount(4)
    await expect(plain.getByRole('listitem')).toHaveCount(1)
    const blank = footers.nth(2).getByRole('list')
    await expect(blank.getByRole('listitem')).toHaveCount(1)
    await expect(blank).toHaveText(locale === 'de-DE' ? 'Datenschutz' : 'Privacy')
    await expect(footers.nth(3).getByRole('navigation')).toHaveCount(0)
    for (const row of [linked, plain]) {
      const item = row.getByRole('listitem').last()
      const reading = await item.ariaSnapshot()
      expect(reading.match(/Version 0\.4\.0/g)).toHaveLength(1)
      expect(reading).not.toContain('v0.4.0')
      const visible = item.getByText('v0.4.0', { exact: true }).filter({ visible: true })
      await expect(visible).toHaveCount(1)
      expect(await visible.evaluate((el) => el.getClientRects().length)).toBe(1)
    }
    const notes = linked.getByRole('link', { name: 'Version 0.4.0', exact: true })
    await expect(notes).toHaveAttribute('href', '#release-notes')
    await linked.getByRole('link').nth(2).focus()
    await page.keyboard.press('Tab')
    await expect(notes).toBeFocused()
    expect(await notes.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe('none')
    await expect(plain.getByRole('link')).toHaveCount(0)
    await footers.nth(1).getByRole('link').last().focus()
    await page.keyboard.press('Tab')
    await expect(footers.nth(2).getByRole('link')).toBeFocused()
  }
  const rows = page.locator('[data-builds] > div')
  for (const [index, build] of [
    'dev',
    'v0.4.0',
    'abcdef0123456789abcdef0123456789abcdef01',
  ].entries()) {
    const row = rows.nth(index)
    await expect(row.getByRole('link')).toHaveCount(2)
    await expect(row.getByText(build, { exact: true })).toBeVisible()
    expect(
      await row.evaluate(
        (el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth,
      ),
    ).toBe(true)
  }
  await page.setViewportSize(size)
}

async function checkPagination(page: Page) {
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 320, height: 720 })
  const navigation = page.getByRole('navigation', { name: 'Seitennavigation' })
  const current = navigation.getByRole('button', { name: 'Seite 500000000' })
  await expect(current).toHaveAttribute('aria-current', 'page')
  expect(
    await navigation.getByRole('button').evaluateAll((buttons) =>
      buttons.every((button) => {
        const bounds = button.getBoundingClientRect()
        const text = document.createRange()
        text.selectNodeContents(button)
        return (
          bounds.left >= 0 &&
          bounds.right <= innerWidth &&
          text.getBoundingClientRect().width <= bounds.width
        )
      }),
    ),
  ).toBe(true)
  const next = navigation.getByRole('button', { name: 'Weiter' })
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(navigation.getByRole('button', { name: 'Seite 500000001' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await page.setViewportSize(size)
}

const problems: string[] = []
const browser = await chromium.launch()
try {
  for (const path of paths) {
    const report = (problem: string) => problems.push(`${path}: ${problem}`)
    const context = await browser.newContext({ hasTouch: path === '/custom', timezoneId: 'UTC' })
    const page = await context.newPage()
    await serve(page, origin)
    if (path === '/provider-return') {
      await checkProvider(page, origin)
      await Promise.all(
        providerAddresses.map(async ([from, address, accepted]) => {
          const context = await browser.newContext()
          const page = await context.newPage()
          await serve(page, from)
          await checkProviderAddress(page, from, address, accepted)
          await context.close()
        }),
      )
    }
    page.on('console', (message) => {
      if (message.type() === 'error') report(`console error: ${message.text()}`)
    })
    page.on('pageerror', (error) => report(`page error: ${error.message}`))
    page.on('requestfailed', (request) => report(`request failed: ${request.url()}`))
    page.on('response', (response) => {
      if (response.status() >= 400) report(`${response.url()} answered ${response.status()}`)
    })
    try {
      await page.goto(origin + path, { waitUntil: 'networkidle' })
      // The error page answers with 200 and replaces the app, and main with it.
      const headings = await page.locator('main h1').count()
      if (headings !== 1) report(`expected one h1 inside main, found ${headings}`)
      if (path === '/sign-in') {
        await expect(page.getByRole('combobox')).toHaveCount(1)
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sign in to Example')
        await page.getByRole('combobox').selectOption('de-DE')
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bei Beispiel anmelden')
        await expect(page.getByRole('link', { name: 'Datenschutz' })).toBeVisible()
        await page.getByRole('combobox').selectOption('en-US')
        await checkSignInMethods(page)
        await page.getByRole('button', { name: 'Use passkey' }).click()
        const signedIn = async () => {
          await expect(page.getByRole('heading', { level: 1 })).toHaveText('Profile')
          await expect(page.getByRole('region', { name: 'Account' })).toHaveCount(0)
        }
        await signedIn()
        await page.goto(origin + path + '?signed=1')
        await signedIn()
      }
      if (path === '/legal') await checkMobilePrivacy(page)
      if (path === '/settings') {
        await checkSettings(page, origin)
        await checkSettingsAccountManagement(page, origin)
        await checkSettingsLayout(page, origin)
      }
      if (path === '/app-parts') await checkAppParts(page)
      if (path === '/account') await checkAccountPage(page, origin)
      if (path === '/page-frames') await checkPageFrames(page, origin)
      if (path === '/custom') {
        await checkCustomPageFrames(page)
        await checkUserMenu(page)
        await checkPagination(page)
        await checkVersions(page)
        await checkAiSettings(page)
        await checkInvitations(page)
        await checkMailHistory(page)
        await checkAccounts(page)
        await checkMobile(page)
        await checkDeletion(page, origin)
        await checkAccountManagement(page, origin)
      }
    } catch (error) {
      report(`the check failed: ${error instanceof Error ? error.message : String(error)}`)
    }
    await context.close()
  }
} finally {
  await browser.close()
}

if (problems.length > 0) {
  for (const problem of new Set(problems)) console.error(`check_pages: ${problem}`)
  process.exit(1)
}
console.log(`check_pages: ${paths.length} pages rendered without an error`)
