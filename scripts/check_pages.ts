// SPDX-License-Identifier: Apache-2.0
import {
  checkAccountManagement,
  checkSettingsAccountManagement,
} from '../tests/account-management.ts'
import { checkScriptPrefetch, checkUserMenuWithPendingPrefetch } from '../tests/playground.ts'
import { checkAccountPage } from './check_account_page.ts'
import { checkCustomPageFrames, checkPageFrames } from './check_page_frames.ts'
import { checkSettings } from './check_settings.ts'
import { origin, paths, serve, waitForScripts } from './playground.ts'
import { checkAppParts } from './check_app_parts.ts'
import { checkAiSettings } from './check_ai_settings.ts'
import {
  checkInvitations,
  checkAccounts,
  checkIdentity,
  checkMobile,
  checkMobilePrivacy,
  checkDeletion,
  checkEmailDeletion,
  checkMailHistory,
  checkProvider,
  checkProviderAddress,
  providerAddresses,
} from './check_accounts.ts'

// Usage: node scripts/check_pages.ts [directory]
import { chromium, expect, type Page } from '@playwright/test'

async function checkSingleProvider(page: Page) {
  const main = page.getByRole('main')
  const button = main.getByRole('button')
  const output = main.locator('output')
  const check = async (heading: string, label: string) => {
    const region = main.getByRole('region', { name: heading, exact: true })
    await expect(region.getByRole('heading', { level: 1 })).toHaveText(heading)
    await expect(main.locator('form, input, select, textarea')).toHaveCount(0)
    await expect(button).toHaveCount(1)
    await expect(region.getByRole('button')).toHaveAccessibleName(label)
    await expect(button).toHaveText(label)
    await expect(button).toHaveAttribute('type', 'button')
  }
  await check('Sign in to Example', 'Sign in with Google')
  await expect(button.locator('img')).toBeVisible()
  await expect(main.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/legal')
  await expect(main.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/legal#terms')
  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()
  await expect(button).toHaveCSS('box-shadow', /0px 0px 0px 3px/)
  await page.keyboard.press('Enter')
  await expect(output).toHaveText('Selections: 1 · ID: work')
  await page.keyboard.press('Space')
  await expect(output).toHaveText('Selections: 2 · ID: work')
  await button.click()
  await expect(output).toHaveText('Selections: 3 · ID: work')

  const url = origin + '/sign-in-single?locale=de-DE'
  await page.goto(url + '&generic=1')
  await check('Bei Beispiel anmelden', 'Anmelden')
  await expect(button.locator('svg[aria-hidden=true]')).toBeVisible()
  await expect(main.getByRole('link')).toHaveText(['Datenschutz', 'Bedingungen'])
  await page.setViewportSize({ width: 360, height: 900 })
  await page.goto(url + '&unknown=1&long=1')
  await check(
    'Bei Beispiel anmelden',
    'Mit Example International Organization for Research and Education anmelden',
  )
  await expect(button.locator('svg[aria-hidden=true]')).toBeVisible()
  expect(
    await button
      .locator('span')
      .evaluate(
        (el) =>
          el.clientHeight > parseFloat(getComputedStyle(el).lineHeight) &&
          el.scrollWidth <= el.clientWidth &&
          document.documentElement.scrollWidth <= innerWidth,
      ),
  ).toBe(true)

  await page.goto(url + '&busy=1')
  await check('Bei Beispiel anmelden', 'Mit Google anmelden')
  await expect(button).toBeDisabled()
  await button.click({ force: true })
  await page.keyboard.press('Tab')
  await expect(button).not.toBeFocused()
  await expect(output).toHaveText('Auswahl: 0 · ID: –')
}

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
  const prefetchPage = await browser.newPage()
  await checkScriptPrefetch(prefetchPage)
  await prefetchPage.close()
  for (const path of paths) {
    const report = (problem: string) => problems.push(`${path}: ${problem}`)
    const context = await browser.newContext({ hasTouch: path === '/custom', timezoneId: 'UTC' })
    const page = await context.newPage()
    if (path === '/sign-in-single') {
      page.on('request', (request) => {
        if (
          ['fetch', 'xhr'].includes(request.resourceType()) &&
          !new URL(request.url()).pathname.startsWith('/_nuxt/')
        )
          report('unexpected API request: ' + request.url())
      })
    }
    await serve(page, origin)
    if (path === '/provider-return') {
      const identity = await browser.newPage()
      await serve(identity, origin)
      await checkIdentity(identity, origin)
      await identity.close()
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
    page.on('requestfailed', (request) => {
      report(`request failed: ${request.url()} (${request.failure()?.errorText})`)
    })
    page.on('response', (response) => {
      if (response.status() >= 400) report(`${response.url()} answered ${response.status()}`)
    })
    try {
      await page.goto(origin + path, { waitUntil: 'networkidle' })
      // The error page answers with 200 and replaces the app, and main with it.
      const headings = await page.locator('main h1').count()
      if (headings !== 1) report(`expected one h1 inside main, found ${headings}`)
      if (path === '/sign-in-single') await checkSingleProvider(page)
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
      }
      if (path === '/app-parts') await checkAppParts(page)
      if (path === '/account') await checkAccountPage(page, origin)
      if (path === '/page-frames') {
        await waitForScripts(page)
        await checkPageFrames(page, origin)
      }
      if (path === '/custom') {
        await checkCustomPageFrames(page)
        await checkUserMenuWithPendingPrefetch(page)
        await checkPagination(page)
        await checkVersions(page)
        await checkAiSettings(page)
        await checkInvitations(page)
        await checkMailHistory(page)
        await checkAccounts(page)
        await checkMobile(page)
        await checkDeletion(page, origin)
        await checkEmailDeletion(page, origin)
        await checkAccountManagement(page, origin)
        await waitForScripts(page)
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
