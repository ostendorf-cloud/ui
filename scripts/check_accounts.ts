// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'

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
  await open('Unlink provider Example ID · reader@example.com')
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
  for (const scenario of ['confirmEmail', 'reset']) {
    await mode.selectOption(scenario)
    const name = scenario === 'reset' ? 'Reset password' : 'Confirm email'
    await open(name)
    expect(new URL(page.url()).hash).toBe('')
    if (scenario === 'reset') await password()
    await submit(name)
    await expect(panel.getByRole('status')).toHaveText('Request succeeded.')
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
  await mode.selectOption('fresh')
  await signup()
  await open('Create API key')
  await dialog.getByLabel('Key name').fill('Reports')
  await dialog.getByLabel('Scope').fill('read')
  await submit('Create API key')
  await expect(dialog.getByRole('status')).toHaveText('Verify your identity again.')
  await dialog.getByLabel('Current password').fill('demo-password')
  await submit('Create API key')
  await expect(dialog).toContainText('demo-once')
  await close()
  await expect(page.getByText('demo-once')).toHaveCount(0)
  await run('Revoke key Reports · read', 'Revoke key')
  await expect(panel).toContainText('You have no API keys.')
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
  await page.reload()
  await expect(page.getByRole('button', { name: 'Anmelden', exact: true })).toBeVisible()
  await page.evaluate(() => localStorage.removeItem('ui-locale'))
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'languages', { value: ['de-AT'], configurable: true }),
  )
  await page.reload()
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
  await page.reload()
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
