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
  await mode.selectOption('legacy')
  await signup()
  await expect(panel.getByLabel('Display name')).toHaveCount(0)
  await logout()
  await mode.selectOption('profileRetry')
  await signup()
  const draft = panel.getByLabel('Display name')
  await draft.fill('Ada')
  await button('Save name').click()
  await expect(panel.getByRole('status')).toContainText('100')
  await expect(draft).toHaveAttribute('aria-invalid', 'true')
  await expect(draft).toBeFocused()
  await button('Save name').click()
  await expect(button('Profile')).toContainText('A')
  await expect(draft).toHaveAttribute('aria-invalid', 'false')
  await draft.fill('Still editing')
  await page.context().clearCookies({ name: 'demo-csrf' })
  await button('Save name').click()
  const unauthorized = 'Check your credentials and try again.'
  await expect(panel.getByRole('status')).toHaveText(unauthorized)
  await expect(draft).toHaveValue('Still editing')
  await expect(draft).toBeFocused()
  const picker = panel.locator('input[type=file]')
  const png = await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]!)
  await picker.setInputFiles({
    name: 'draft.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  })
  await button('Save picture').click()
  await expect(panel.getByRole('status')).toHaveText(unauthorized)
  await expect(picker).toBeFocused()
  await expect(panel.getByRole('img', { name: 'Picture preview' })).toBeVisible()
  await expect(draft).toHaveValue('Still editing')
  await mode.selectOption('profileSlow')
  await signup()
  await draft.fill('Pending name')
  await button('Save name').click()
  await expect(button('Save name')).toBeDisabled()
  await expect(button('Profile')).toBeDisabled()
  await mode.selectOption('full')
  await open('Request password reset')
  await email()
  await submit('Request password reset')
  await expect(panel.getByRole('status')).toHaveText('Request succeeded.')
  await signup()
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await checkProfile(page, true)
  await expect(panel).not.toContainText('Pending name')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.setViewportSize(size)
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
  await draft.fill('Expired')
  await button('Save name').click()
  await expect(button('Sign in')).toBeVisible()
  await expect(draft).toHaveCount(0)
  await expect(panel.getByRole('status')).toHaveText(unauthorized)
  await expect(panel.getByRole('status')).toBeFocused()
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
  await expect(page.getByLabel('Anzeigename')).toBeVisible()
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
  await checkProfile(page, false)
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

async function checkProfile(page: Page, touch: boolean) {
  const panel = page.getByRole('region', { name: 'Account', exact: true })
  const button = (name: string) => panel.getByRole('button', { name, exact: true })
  const activate = async (name: string) => {
    const target = button(name)
    if (touch) await target.tap()
    else {
      await target.focus()
      await target.press('Enter')
    }
  }
  const name = panel.getByLabel('Display name', { exact: true })
  const trigger = button('Profile')
  const log = page.locator('details').filter({ hasText: 'Demo requests' })
  const writes = log.getByText('PUT accounts/current/profile', { exact: true })
  const original = await writes.count()
  const counters = log.locator('p')
  const before = (await counters.textContent())!
  const color = () =>
    trigger
      .locator('span')
      .last()
      .evaluate((el) => getComputedStyle(el).backgroundColor)
  const start = await color()
  for (const value of ['   ', 'a\tb', '🙂'.repeat(101)]) {
    await name.fill(value)
    await name.press('Enter')
    await expect(panel.getByRole('alert')).toContainText('100')
  }
  await expect(writes).toHaveCount(original)
  await name.fill('🙂'.repeat(100))
  await name.press('Enter')
  await expect(button('Clear name')).toBeVisible()
  await expect(counters).toHaveText(
    before.replace(/Updates (\d+)/, (_, n) => 'Updates ' + (Number(n) + 1)),
  )
  await name.fill('  Zoë 李  ')
  await activate('Save name')
  await expect(name).toHaveValue('Zoë 李')
  await expect(trigger).toContainText('Z李')
  expect(await color()).toBe(start)
  await activate('Profile')
  await expect(page.getByRole('menu')).toContainText('Zoë 李')
  await expect(page.getByRole('menu')).toContainText('reader@example.com')
  await page.keyboard.press('Escape')
  const input = panel.locator('input[type=file]')
  await expect(name).toHaveAttribute('data-slot', 'input')
  await expect(input).toHaveAttribute('data-slot', 'input')
  const preview = panel.getByRole('img', { name: 'Picture preview' })
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'red'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = 'blue'
    ctx.fillRect(256, 0, 256, 256)
    ctx.clearRect(0, 0, 512, 16)
    return canvas.toDataURL().split(',')[1]!
  })
  const file = { name: 'crop.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
  await input.setInputFiles({ ...file, buffer: Buffer.alloc(10) })
  await expect(panel.getByRole('alert')).toContainText('JPEG')
  await input.setInputFiles({ ...file, buffer: Buffer.alloc(5 * 1024 * 1024 + 1) })
  await expect(panel.getByRole('alert')).toContainText('5 MiB')
  await input.setInputFiles(file)
  await expect(preview).toBeVisible()
  await button('Cancel').last().press('Enter')
  await expect(input).toBeFocused()
  const uploads = log.getByText('PUT accounts/current/profile/picture', { exact: true })
  await expect(uploads).toHaveCount(0)
  const pixel = (y = 20) =>
    trigger.locator('img').evaluate((img, row) => {
      const c = document.createElement('canvas').getContext('2d')!
      c.drawImage(img, 0, 0)
      return Array.from(c.getImageData(20, row, 1, 1).data)
    }, y)
  for (const right of [true, false]) {
    await input.setInputFiles(file)
    const horizontal = panel.getByRole('slider', { name: 'Horizontal position' })
    await panel.getByRole('slider', { name: 'Zoom' }).press('ArrowRight')
    await panel.getByRole('slider', { name: 'Vertical position' }).press('End')
    if (touch) {
      const box = await horizontal.boundingBox()
      await horizontal.tap({ position: { x: right ? box!.width - 4 : 4, y: 15 } })
    } else {
      await horizontal.press(right ? 'End' : 'Home')
      await expect(horizontal).toBeFocused()
      expect(await horizontal.evaluate((el) => el.matches(':focus-visible'))).toBe(true)
    }
    const channel = right ? 2 : 0
    await expect
      .poll(() =>
        preview.evaluate(
          (el, i) => (el as HTMLCanvasElement).getContext('2d')!.getImageData(20, 20, 1, 1).data[i],
          channel,
        ),
      )
      .toBe(255)
    const corner = await preview.evaluate((el) =>
      Array.from((el as HTMLCanvasElement).getContext('2d')!.getImageData(20, 2, 1, 1).data),
    )
    expect(corner).toEqual([255, 255, 255, 255])
    await activate('Save picture')
    await expect(preview).toHaveCount(0)
    await expect.poll(async () => (await pixel())[channel]).toBeGreaterThan(240)
    expect(Math.min(...(await pixel(2)))).toBeGreaterThan(240)
    await expect(input).toHaveAccessibleName('Replace picture')
  }
  await expect(uploads).toHaveCount(2)
  const reads = await log.getByText(/^GET accounts\/.+\/pictures\//).allTextContents()
  expect(new Set(reads).size).toBe(2)
  await page.getByRole('button', { name: 'Reload profile' }).press('Enter')
  await expect(name).toHaveValue('Zoë 李')
  await expect.poll(async () => (await pixel())[0]).toBeGreaterThan(240)
  await activate('Remove picture')
  await expect(trigger).toContainText('Z李')
  await activate('Clear name')
  await expect(name).toHaveValue('')
  await expect(trigger).toContainText('R')
  await expect(page.getByRole('img', { name: '李 明' })).toHaveText('李明')
  await expect(page.getByRole('img', { name: 'Élodie' })).toHaveText('É')
}
