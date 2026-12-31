// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'

export async function checkAccountManagement(page: Page, origin: string) {
  await page.goto(origin + '/custom', { waitUntil: 'networkidle' })
  const mode = page.getByLabel('Account demo')
  const locale = page.getByLabel('English / Deutsch')
  const account = page.getByRole('region', { name: 'Account', exact: true })
  const sessions = account.getByRole('region', { name: 'Active sessions' })
  const requests = page
    .locator('details')
    .filter({ has: page.getByText('Demo requests', { exact: true }) })
  const writes = requests.getByText('POST sessions/logout-all', { exact: true })
  const dialog = page.getByRole('alertdialog')
  const logout = sessions.getByRole('button', { name: 'Sign out everywhere' })
  const others = page.getByRole('button', { name: 'Sign out all other devices' })
  const firstName = account.getByRole('textbox', { name: 'First name', exact: true })
  const lastName = account.getByRole('textbox', { name: 'Last name', exact: true })
  await locale.selectOption('en-US')
  await page.getByText('Demo requests', { exact: true }).evaluate((summary) => {
    summary.closest('details')!.open = true
  })

  let googleSource = ''
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${colorScheme}\\b`))
    await mode.selectOption('sessionsEmpty')
    await expect(sessions.getByRole('status')).toHaveText('There are no active sessions.')
    await mode.selectOption('sessionsRetry')
    const firstPage = sessions.getByRole('listitem')
    await expect(firstPage).toHaveCount(1)
    await expect(sessions.getByText('Current session')).toBeVisible()
    await expect(others).toHaveCount(0)
    await expect(firstPage.locator('time').first()).toHaveText('Dec 12, 2026, 8:30 AM', {
      useInnerText: true,
    })
    const links = account.getByRole('link', { name: /^Manage .* account$/ })
    await expect(links).toHaveCount(1)
    await expect(links).toHaveAttribute('href', 'https://example.com/account')
    await expect(account.getByRole('button', { name: 'Change password' })).toBeVisible()
    const google = account
      .getByRole('button', { name: 'Link provider Google' })
      .locator('img:visible')
    await expect(google).toHaveCount(1)
    await expect
      .poll(() => google.evaluate((image) => (image as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0)
    if (colorScheme === 'light') {
      googleSource = await google.evaluate((image) => (image as HTMLImageElement).src)
    } else {
      await expect(google).toHaveJSProperty('src', googleSource)
    }

    await expect(firstName).toHaveValue('Ada')
    await expect(lastName).toHaveValue('Example')
    await expect(account.getByText('Ada Example', { exact: true })).toBeVisible()
    await expect(requests.getByText(/^GET accounts\/.+\/pictures\//).last()).toBeVisible()
    await firstName.fill('Grace')
    await firstName.press('Enter')
    await expect(firstName).toBeFocused()
    await expect(lastName).toHaveValue('Example')
    await expect(
      requests.getByText('Profile fields first_name', { exact: true }).last(),
    ).toBeVisible()
    const clearLast = account.getByRole('button', { name: 'Clear last name' })
    await expect(clearLast).toBeEnabled()
    await clearLast.press('Enter')
    await expect(lastName).toHaveValue('')
    await expect(firstName).toHaveValue('Grace')
    await expect(
      requests.getByText('Profile fields last_name', { exact: true }).last(),
    ).toBeVisible()

    const more = sessions.getByRole('button', { name: 'Load more sessions' })
    await expect(more).toBeEnabled()
    await more.focus()
    await expect(more).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(sessions.getByRole('alert')).toHaveText('Could not load sessions.')
    await expect(firstPage).toHaveCount(1)
    const retry = sessions.getByRole('button', { name: 'Retry loading sessions' })
    await expect(retry).toBeFocused()
    expect(await retry.evaluate((button) => button.matches(':focus-visible'))).toBe(true)
    await page.keyboard.press('Enter')
    await expect(firstPage).toHaveCount(2)
    await expect(more).toBeFocused()
    expect(await more.evaluate((button) => button.matches(':focus-visible'))).toBe(true)
    await page.keyboard.press('Enter')
    await expect(firstPage).toHaveCount(3)
    await expect(sessions.getByText('Current session')).toHaveCount(1)
    await expect(sessions.getByRole('heading')).toBeFocused()

    const before = await writes.count()
    const completions = colorScheme === 'light' ? 0 : 1
    await logout.press('Enter')
    await expect(dialog.getByText(/including this one/)).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog).toHaveCount(0)
    await expect(logout).toBeFocused()
    await expect(writes).toHaveCount(before)

    await logout.press('Enter')
    await page.keyboard.press('Tab')
    const confirm = dialog.getByRole('button', { name: 'End all sessions' })
    await expect(confirm).toBeFocused()
    expect(await confirm.evaluate((button) => button.matches(':focus-visible'))).toBe(true)
    await page.keyboard.press('Enter')
    await expect(confirm).toBeDisabled()
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('alert')).toHaveText('Could not end sessions. Try again.')
    await expect(confirm).toBeFocused()
    await expect(writes).toHaveCount(before + 1)
    await expect(requests).toContainText('Logout completions ' + completions)
    await page.keyboard.press('Enter')
    await expect(dialog).toHaveCount(0)
    await expect(account.getByRole('button', { name: 'Profile' })).toHaveCount(0)
    await expect(requests).toContainText('Logout completions ' + (completions + 1))
    await expect(writes).toHaveCount(before + 2)

    await mode.selectOption('sessionsInitialRetry')
    await expect(retry).toBeVisible()
    await retry.focus()
    await page.keyboard.press('Enter')
    await expect(retry).toBeDisabled()
    await expect(retry).toBeFocused()
    await expect(more).toBeFocused()
    await expect(firstPage).toHaveCount(1)

    await mode.selectOption('sessionsExpired')
    await expect(firstPage).toHaveCount(1)
    await expect(sessions.getByText('Current session')).toBeVisible()
    await more.focus()
    await expect(more).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(account.getByRole('button', { name: 'Profile' })).toHaveCount(0)
    await expect(sessions).toHaveCount(0)
    await expect(requests).toContainText('Logout completions ' + (completions + 1))
    await expect(writes).toHaveCount(before + 2)
  }

  await mode.selectOption('sessions')
  await expect(others).toHaveCount(0)
  await locale.selectOption('de-DE')
  const german = page.getByRole('region', { name: 'Aktive Sitzungen' })
  await expect(german.getByText('Aktuelle Sitzung')).toBeVisible()
  await expect(german.locator('time').first()).toContainText('12.12.2026')
  await locale.selectOption('en-US')
  await page.emulateMedia({ colorScheme: 'light' })
  await mode.selectOption('full')
}

export async function checkSettingsAccountManagement(page: Page, origin: string) {
  await page.goto(origin + '/settings?account=sessions', { waitUntil: 'networkidle' })
  const sessions = page.getByRole('region', { name: 'Active sessions' })
  await expect(sessions.getByText('Current session')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Manage Example ID account' })).toHaveAttribute(
    'href',
    'https://example.com/account',
  )
  await sessions.getByRole('button', { name: 'Sign out everywhere' }).press('Enter')
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'End all sessions' })
    .press('Enter')
  await expect(sessions).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: 'All sessions ended.' })).toBeVisible()
}
