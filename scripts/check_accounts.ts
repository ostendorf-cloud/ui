// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'

export async function checkMailHistory(page: Page) {
  const landing = new URL('/custom?mail=reset', page.url()).href
  const fragment = 'm'.repeat(43)
  const checkEntry = async (url: string) => {
    await expect(page).toHaveURL(url)
    expect(
      await page.evaluate((value) => JSON.stringify(history.state).includes(value), fragment),
    ).toBe(false)
  }
  await page.goto(landing + '#' + fragment, { waitUntil: 'networkidle' })
  const reset = page.getByRole('button', { name: 'Reset password', exact: true })
  await expect(reset).toBeVisible()
  await checkEntry(landing)
  await page.getByRole('link', { name: 'Forms', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Forms', exact: true, level: 1 })).toBeVisible()
  await checkEntry(new URL('/forms', landing).href)
  await page.goBack()
  await checkEntry(landing)
  await expect(page.getByLabel('Account demo')).toHaveValue('full')
  await expect(reset).toHaveCount(0)
}

export async function checkAccounts(page: Page) {
  const panel = page.getByRole('region', { name: 'Account', exact: true })
  const mode = page.getByLabel('Account demo')
  const dialog = page.getByRole('dialog')
  const button = (name: string) => panel.getByRole('button', { name, exact: true })
  const open = async (name: string) => {
    await button(name).click()
    await expect(dialog).toBeVisible()
  }
  const submit = async (name: string) => dialog.getByRole('button', { name, exact: true }).click()
  const close = async () => {
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  }
  const run = async (name: string, action = name) => {
    await open(name)
    await submit(action)
  }
  const email = () => dialog.getByLabel('Email', { exact: true }).fill('reader@example.com')
  const password = () => dialog.getByLabel('New password').fill('demo-password')
  const signup = async () => {
    await open('Create account')
    await email()
    await password()
    await submit('Create account')
    await expect(button('Profile')).toBeVisible()
  }
  const pin = async (value: string) => {
    await dialog.getByRole('textbox').first().focus()
    await page.keyboard.type(value)
  }
  const logout = async () => {
    await button('Profile').click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(button('Sign in')).toBeVisible()
  }
  await expect(button('Sign in')).toBeVisible()
  await mode.selectOption('slow')
  await expect(panel.getByRole('status')).toHaveText('Please wait…')
  await expect(button('Sign in')).toHaveCount(0)
  await mode.selectOption('fail')
  await expect(panel.getByRole('status')).toHaveText('Request failed. Try again.')
  await button('Try again').click()
  await expect(button('Sign in')).toBeVisible()
  await mode.selectOption('restricted')
  await expect(button('Create account')).toHaveCount(0)
  await expect(button('Sign in with Example ID')).toHaveCount(0)
  await open('Sign in')
  await email()
  await dialog.getByLabel('Password').fill('demo-password')
  await submit('Sign in')
  await expect(dialog.getByRole('heading')).toHaveText('Finish sign-in')
  await expect(page.getByText('Profile', { exact: true })).toHaveCount(0)
  await pin('000000')
  await submit('Finish sign-in')
  await expect(dialog.getByRole('status')).toHaveText('Check the code and try again.')
  await pin('123456')
  await submit('Finish sign-in')
  await expect(button('Profile')).toBeVisible()
  for (const name of [
    'Create API key',
    'Set up authenticator',
    'Send confirmation email',
    'Add passkey',
    'Delete account',
  ])
    await expect(button(name)).toHaveCount(0)
  await expect(page.locator('details').filter({ hasText: 'Demo requests' })).not.toContainText(
    /api-keys|deletion|totp|email-confirmation|oidc|passkeys/,
  )
  await logout()
  await mode.selectOption('mixed')
  await expect(button('Use passkey')).toBeVisible()
  for (const name of ['Sign in', 'Create account', 'Sign in with Example ID'])
    await expect(button(name)).toHaveCount(0)
  const requests = page.locator('details').filter({ hasText: 'Demo requests' })
  await expect(requests.getByText('POST accounts', { exact: true })).toHaveCount(0)
  await run('Use passkey')
  const unlink = 'Unlink provider Example ID · reader@example.com'
  await open(unlink + ' · second')
  await expect(dialog).toContainText('Example ID · reader@example.com · second')
  await expect(dialog.getByRole('option', { name: 'Example ID' })).toHaveCount(0)
  await dialog.getByRole('combobox').selectOption('passkey')
  await submit('Unlink provider')
  await expect(dialog).toHaveCount(0)
  await expect(button(unlink + ' · second')).toHaveCount(0)
  await expect(button(unlink + ' · sample')).toBeVisible()
  await expect(button('Link provider Example ID')).toHaveCount(0)
  await expect(requests).toContainText('POST accounts/current/oidc/unlink')
  await expect(requests).not.toContainText('oidc/start')
  await open('Change password')
  await password()
  await submit('Change password')
  await expect(button('Use passkey')).toBeVisible()
  await expect(requests).toContainText('POST accounts/current/password')
  await mode.selectOption('full')
  await open('Request password reset')
  await email()
  await submit('Request password reset')
  await expect(panel.getByRole('status')).toHaveText('Request succeeded.')
  await signup()
  await run('Send confirmation email')
  await run('Set up authenticator')
  await expect(dialog).toContainText('otpauth:')
  await pin('123456')
  await submit('Confirm authenticator')
  await expect(dialog).toContainText('abcde-23456')
  await close()
  await run('Replace recovery codes')
  await expect(dialog).toContainText('abcde-23456')
  await close()
  await run('Disable authenticator')
  await run('Add passkey')
  await open('Remove passkey AQID')
  await dialog.getByRole('combobox').selectOption('passkey')
  await submit('Remove passkey')
  await run('Link provider Example ID', 'Link provider')
  await open(unlink + ' · sample')
  await dialog.getByRole('combobox').selectOption('provider:demo')
  await submit('Unlink provider')
  await open('Change password')
  await password()
  await submit('Change password')
  await expect(button('Sign in')).toBeVisible()
  await run('Use passkey')
  await logout()
  await run('Sign in with Example ID', 'Sign in with')
  await submit('Recovery code')
  await dialog.getByLabel('Recovery code').fill('abcde-23456')
  await submit('Finish sign-in')
  await open('Delete account')
  await close()
  await expect(page.locator('details').filter({ hasText: 'Demo requests' })).not.toContainText(
    'POST accounts/current/deletion',
  )
  await open('Delete account')
  await dialog.getByLabel('Current password').fill('invalid')
  await submit('Delete account')
  await expect(dialog.getByRole('status')).toHaveText('Check your credentials and try again.')
  await dialog.getByLabel('Current password').fill('demo-password')
  await submit('Delete account')
  await expect(panel.getByRole('status')).toHaveText('Account disabled. Cleanup is pending.')
  await expect(button('Profile')).toHaveCount(0)
  await signup()
  await run('Add passkey')
  await open('Delete account')
  await dialog.getByRole('combobox').selectOption('passkey')
  await submit('Delete account')
  await expect(panel.getByRole('status')).toHaveText('Account disabled. Cleanup is pending.')
  await signup()
  await run('Link provider Example ID', 'Link provider')
  await open('Delete account')
  await dialog.getByRole('combobox').selectOption('provider:demo')
  await submit('Delete account')
  await expect(panel.getByRole('status')).toHaveText('Account disabled. Cleanup is pending.')
  await mode.selectOption('confirmEmail')
  await run('Confirm email')
  expect(new URL(page.url()).hash).toBe('')
  await expect(panel.getByRole('status')).toHaveText('Request succeeded.')
  const resets = requests.getByText('POST password-resets/confirm', { exact: true })
  for (const scenario of ['reset', 'resetOther']) {
    await mode.selectOption(scenario)
    await signup()
    await open('Reset password')
    expect(new URL(page.url()).hash).toBe('')
    const input = dialog.getByLabel('New password')
    const before = await resets.count()
    for (const length of [5, 9, 201]) {
      await input.fill('𐐀'.repeat(length))
      await submit('Reset password')
      await expect(dialog.getByRole('status')).toHaveText('Check the required fields.')
      await expect(resets).toHaveCount(before)
    }
    await input.fill('𐐀'.repeat(scenario === 'reset' ? 10 : 200))
    await submit('Reset password')
    await expect(panel.getByRole('status')).toHaveText('Request succeeded.')
    await expect(resets).toHaveCount(before + 1)
    await expect(button(scenario === 'reset' ? 'Sign in' : 'Profile')).toBeVisible()
    await expect(button('Reset password')).toHaveCount(0)
  }
  for (const scenario of ['cancel', 'unsupported']) {
    await mode.selectOption(scenario)
    await run('Use passkey')
    await expect(dialog.getByRole('status')).toHaveText(
      scenario === 'cancel'
        ? 'You canceled the request.'
        : 'This method is unavailable in your browser.',
    )
    await close()
  }
  await mode.selectOption('cancel')
  await run('Sign in with Example ID', 'Sign in with')
  await expect(dialog.getByRole('status')).toHaveText('You canceled the request.')
  await close()
  await mode.selectOption('expired')
  await signup()
  await run('Send confirmation email')
  await expect(button('Sign in')).toBeVisible()
  const createKey = async () => {
    await open('Create API key')
    await dialog.getByLabel('Key name').fill('Reports')
    await dialog.getByLabel('Scope').fill('read')
    await submit('Create API key')
  }
  await mode.selectOption('fresh')
  await signup()
  await createKey()
  await expect(dialog.getByRole('status')).toHaveText('Verify your identity again.')
  await dialog.getByLabel('Current password').fill('demo-password')
  await submit('Create API key')
  await expect(dialog).toContainText('demo-once')
  await close()
  await expect(page.getByText('demo-once')).toHaveCount(0)
  await open('Revoke key Reports · read · 1')
  await expect(dialog).toContainText('Reports · read · 1')
  await submit('Revoke key')
  await expect(panel).toContainText('You have no API keys.')
  await mode.selectOption('refreshFailure')
  await signup()
  const retryAfterIssue = async (value: string) => {
    await expect(dialog).toContainText(value)
    await close()
    await expect(panel.getByRole('status')).toHaveText('Request failed. Try again.')
    await button('Try again').click()
    await expect(button('Profile')).toBeVisible()
    await expect(page.getByText(value)).toHaveCount(0)
  }
  await run('Set up authenticator')
  await expect(dialog).toContainText('otpauth:')
  await pin('123456')
  await submit('Confirm authenticator')
  await retryAfterIssue('abcde-67890')
  await expect(button('Replace recovery codes')).toBeVisible()
  for (let i = 0; i < 2; i++) {
    await createKey()
    await retryAfterIssue('demo-once')
  }
  const firstKey = 'Revoke key Reports · read · 1'
  const secondKey = 'Revoke key Reports · read · 2'
  await expect(button(firstKey)).toBeVisible()
  await open(secondKey)
  await expect(dialog).toContainText('Reports · read · 2')
  await submit('Revoke key')
  await expect(button(secondKey)).toHaveCount(0)
  await expect(button(firstKey)).toBeVisible()
  await mode.selectOption('sessionLoss')
  await signup()
  await createKey()
  await expect(button('Sign in')).toBeVisible()
  await expect(page.getByText('demo-once')).toHaveCount(0)
  await mode.selectOption('missing')
  await signup()
  await button('Account language').click()
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
  await page.getByRole('button', { name: 'Bestätigungsmail senden' }).click()
  await submit('Bestätigungsmail senden')
  await expect(dialog.getByRole('status')).toHaveText(
    'Die Anfrage ist fehlgeschlagen. Versuche es erneut.',
  )
  await close()
  await page.reload({ waitUntil: 'networkidle' })
  await expect(page.getByRole('button', { name: 'Anmelden', exact: true })).toBeVisible()
  await page.evaluate(() => localStorage.removeItem('ui-locale'))
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'languages', { value: ['de-AT'], configurable: true }),
  )
  await page.reload({ waitUntil: 'networkidle' })
  await expect(page.getByRole('button', { name: 'Anmelden', exact: true })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('ui-locale'))).toBeNull()
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem
    const set = Storage.prototype.setItem
    Storage.prototype.getItem = function (key) {
      if (key === 'ui-locale') throw new DOMException('blocked')
      return get.call(this, key)
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'ui-locale') throw new DOMException('blocked')
      set.call(this, key, value)
    }
    Object.defineProperty(navigator, 'languages', { value: ['fr-FR'], configurable: true })
  })
  await page.reload({ waitUntil: 'networkidle' })
  await expect(button('Sign in')).toBeVisible()
  await button('Account language').click()
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
  await expect(page.getByRole('button', { name: 'Anmelden', exact: true })).toBeVisible()
}

export async function checkAccountKeyboard(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  const key = (value: string) => page.keyboard.press(value)
  await button('Create account').focus()
  await key('Enter')
  await expect(dialog.getByLabel('Email')).toBeFocused()
  await page.keyboard.type('reader@example.com')
  await key('Tab')
  await page.keyboard.type('demo-password')
  await key('Enter')
  await expect(button('Profile')).toBeVisible()
  await expect(dialog).toHaveCount(0)
  await button('Profile').focus()
  await key('Enter')
  await expect(page.getByRole('menuitem', { name: 'Account', exact: true })).toBeFocused()
  await key('Escape')
  await expect(button('Profile')).toBeFocused()
  await button('Delete account').focus()
  await key('Enter')
  await expect(dialog.getByRole('combobox')).toBeFocused()
  await key('Tab')
  await page.keyboard.type('invalid')
  await key('Enter')
  await expect(dialog.getByRole('status')).toHaveText('Check your credentials and try again.')
  await key('Escape')
  await expect(button('Delete account')).toBeFocused()
}
