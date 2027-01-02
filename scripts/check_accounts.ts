// SPDX-License-Identifier: Apache-2.0
import {
  matchesProviderReturnPath,
  prepareProvider,
  providerAccountUrl,
} from '../app/accounts/provider.ts'
import { waitForScripts } from './playground.ts'
import confirmationEnglish from '../app/accounts/confirmation.en-US.json' with { type: 'json' }
import confirmationGerman from '../app/accounts/confirmation.de-DE.json' with { type: 'json' }
import deletionEnglish from '../app/accounts/deletion.en-US.json' with { type: 'json' }
import deletionGerman from '../app/accounts/deletion.de-DE.json' with { type: 'json' }
import { english, german } from '../.playground/app/accounts/labels.ts'
import { expect, type Locator, type Page } from '@playwright/test'
import {
  accountHeader,
  accountClient,
  AccountError,
  type MobileConfig,
} from '../app/accounts/client.ts'

export async function checkTransport() {
  const mount = 'https://chosen.example:444/team/accounts'
  const path = '/v1/sessions/current'
  const params = { header: { Origin: 'https://web.example' } }
  const calls: Request[] = []
  const send = async (request: Request) => {
    calls.push(request)
    return Response.json({})
  }
  const original = globalThis.fetch
  const browser = { mount: '/auth', csrfCookie: 'demo' }
  try {
    Object.assign(globalThis, {
      location: { origin: params.header.Origin, pathname: '/sign-in' },
      document: { cookie: 'demo=value' },
      fetch: send,
    })
    const landing = '/account/return'
    expect(matchesProviderReturnPath('/', '/')).toBe(true)
    expect(matchesProviderReturnPath('//', '/')).toBe(false)
    for (const pathname of [landing, landing + '/'])
      expect(matchesProviderReturnPath(pathname, landing)).toBe(true)
    for (const pathname of [
      landing + '//',
      landing + '/more',
      landing + 's',
      '/other' + landing,
      '/Account/return',
      '/account/%72eturn',
      landing + '%2F',
    ])
      expect(matchesProviderReturnPath(pathname, landing)).toBe(false)
    Object.assign(globalThis, { sessionStorage: { removeItem: () => undefined } })
    const prepare = (providerReturnPath: string) =>
      prepareProvider(
        { ...browser, providerReturnPath },
        new AbortController().signal,
        { action: 'provider' },
        'login',
      )
    expect(prepare(landing)).toBeInstanceOf(Function)
    for (const providerReturnPath of [
      landing + '/',
      landing + '//',
      '/v1/oidc/demo/callback',
      '/account/../return',
    ])
      expect(() => prepare(providerReturnPath)).toThrow(
        expect.objectContaining({ status: 0, code: 'unsupported' }),
      )
    expect(() => accountClient({ ...browser, mount })).toThrow()
    await accountClient(browser).DELETE(path, { params })
    expect(calls[0]?.credentials).toBe('same-origin')
    expect(calls[0]?.headers.get('X-CSRF-Token')).toBe('value')
    document.cookie = ''
    await expect(accountClient(browser).DELETE(path, { params })).rejects.toMatchObject({
      status: 401,
    })
    await accountClient({ ...browser, fetch: send }).GET(path)
    expect(calls).toHaveLength(2)
    expect(calls[1]?.mode).toBe('same-origin')
    const logoutAll = '/v1/sessions/logout-all'
    const logoutOthers = '/v1/sessions/logout-others'
    await expect(accountClient(browser).POST(logoutOthers, { params })).rejects.toMatchObject({
      status: 401,
    })
    await expect(accountClient(browser).POST(logoutAll, { params })).rejects.toMatchObject({
      status: 401,
    })
    expect(calls).toHaveLength(2)
    document.cookie = 'demo=renewed'
    const { response } = await accountClient({
      ...browser,
      fetch: async (request) => {
        calls.push(request)
        return new Response(null, { status: 204 })
      },
    }).POST(logoutOthers, { params })
    expect(response.status).toBe(204)
    const others = calls.pop()!
    expect(others.url).toBe(params.header.Origin + browser.mount + logoutOthers)
    expect(others.method).toBe('POST')
    expect(others.credentials).toBe('same-origin')
    expect(others.headers.get('X-CSRF-Token')).toBe('renewed')
    expect(others.headers.get('Origin')).toBe(params.header.Origin)
    expect(others.body).toBeNull()
    await accountClient(browser).POST(logoutAll, { params })
    expect(calls[2]?.headers.get('X-CSRF-Token')).toBe('renewed')
    expect(calls[2]?.headers.get('Origin')).toBe(params.header.Origin)
    expect(calls.pop()?.body).toBeNull()
    expect(providerAccountUrl('https://example.com/account')).toBe('https://example.com/account')
    for (const value of [
      undefined,
      '',
      '/account',
      '//example.com/account',
      'javascript:alert(0)',
      'http://example.com/account',
      'https://user@example.com/account',
      'https://:@example.com/account',
      'https:///example.com/account',
    ])
      expect(providerAccountUrl(value)).toBeUndefined()
    Object.defineProperty(document, 'cookie', {
      get() {
        throw Error('cookie')
      },
    })
    const mobile: MobileConfig = { mount, mobile: { async signOut() {} }, fetch: send }
    for (const invalid of [
      '/auth',
      'http://chosen.example',
      'https://user@chosen.example',
      'https://@chosen.example',
      ...['?', '#', '/..', '/./a', '/%2e%2e', '/%252f', '/a%5cb', '//a', '/a\\b', '/a\nb'].map(
        (s) => mount + s,
      ),
    ])
      expect(() => accountClient({ ...mobile, mount: invalid })).toThrow()
    expect(() => accountClient({ ...mobile, fetch: undefined! })).toThrow()
    const api = accountClient(mobile)
    const beforeSessions = calls.length
    await expect(api.GET('/v1/sessions')).rejects.toMatchObject({ code: 'unsupported' })
    await expect(api.POST(logoutOthers, { params })).rejects.toMatchObject({ code: 'unsupported' })
    await expect(api.POST('/v1/sessions/logout-all', { params })).rejects.toMatchObject({
      code: 'unsupported',
    })
    expect(calls).toHaveLength(beforeSessions)
    for (const init of [
      { baseUrl: mount + '2' },
      { baseUrl: 'https://chosen.example:445' },
      { fetch: send },
      { middleware: [] },
      { Request },
      { headers: { Cookie: 'sample' }, params: { header: { Cookie: null } } },
      { credentials: 'include' },
      { cache: 'default' },
      { redirect: 'follow' },
      { params },
      ...['Authorization', 'Cookie', 'Origin', 'X-CSRF-Token'].map((k) => ({
        headers: { [k]: 'sample' },
      })),
    ])
      await expect(api.GET(path, init)).rejects.toBeInstanceOf(AccountError)
    await expect(api.GET('/v1/../outside' as typeof path)).rejects.toBeInstanceOf(AccountError)
    expect(calls).toHaveLength(2)
    await api.GET('/v1/invitations', { params: { query: { status: 'open', cursor: 'a/b' } } })
    await accountClient({ ...mobile, mount: mount + '/' }).DELETE(path, {
      params: { header: accountHeader(mobile) },
    })
    expect(calls[2]?.url).toBe(mount + '/v1/invitations?status=open&cursor=a%2Fb')
    expect(calls[3]?.url).toBe(mount + path)
    for (const request of calls.slice(2)) {
      expect(request.credentials).toBe('omit')
      expect(request.redirect).toBe('error')
      expect(request.cache).toBe('no-store')
      expect([...request.headers.keys()]).toEqual([])
    }
    const echo = 'sample-private-value'
    for (const status of [401, 403, 409, 500, 302, 0]) {
      let attempts = 0
      const client = accountClient({
        ...mobile,
        async fetch() {
          attempts++
          if (!status) throw Error(echo)
          if (status === 302) return Response.redirect('https://other.example')
          return Response.json(
            { code: status === 409 ? 'deletion_refused' : echo, reason: echo, detail: echo },
            { status },
          )
        },
      })
      const error = await client.GET(path).catch((e) => e)
      expect(error).toBeInstanceOf(AccountError)
      expect(error.status).toBe(status === 302 ? 0 : status)
      expect(String(error) + JSON.stringify(error)).not.toContain(echo)
      expect(attempts).toBe(1)
    }
    for (const url of [
      mount + '2/v1',
      'https://chosen.example:445/team/accounts/v1',
      'https://other.example/team/accounts/v1',
      mount + path,
    ]) {
      const response = Response.json({})
      Object.defineProperties(response, {
        url: { value: url },
        redirected: { value: url === mount + path },
      })
      await expect(
        accountClient({ ...mobile, fetch: async () => response }).GET(path),
      ).rejects.toBeInstanceOf(AccountError)
    }
    const controller = new AbortController()
    const late = accountClient(
      {
        ...mobile,
        async fetch(request) {
          controller.abort()
          expect(request.signal.aborted).toBe(true)
          return Response.json({})
        },
      },
      controller.signal,
    )
    await expect(late.GET(path)).rejects.toMatchObject({ name: 'AbortError' })
    for (const fail of [true, false]) {
      const session = new AbortController()
      const delayed = accountClient({
        ...mobile,
        mobile: { ...mobile.mobile, signal: session.signal },
        async fetch() {
          const response = new Response(null, { status: 401 })
          response.json = async () => {
            await Promise.resolve()
            session.abort('sample-private-value')
            if (fail) throw new Error('sample-private-value')
            return { code: 'unauthorized' }
          }
          return response
        },
      })
      await expect(delayed.GET(path)).rejects.toMatchObject({
        name: 'AbortError',
        message: 'Canceled',
      })
    }
  } finally {
    globalThis.fetch = original
    Reflect.deleteProperty(globalThis, 'location')
    Reflect.deleteProperty(globalThis, 'document')
    Reflect.deleteProperty(globalThis, 'sessionStorage')
  }
}

export async function checkMailHistory(page: Page) {
  const landing = new URL('/custom?mail=reset', page.url()).href
  const fragment = 'm'.repeat(43)
  const checkEntry = async (url: string) => {
    await expect(page).toHaveURL(url)
    expect(
      await page.evaluate((value) => JSON.stringify(history.state).includes(value), fragment),
    ).toBe(false)
  }
  await waitForScripts(page)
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
  await checkTransport()
  const panel = page.getByRole('region', { name: 'Account', exact: true })
  const mode = page.getByLabel('Account demo')
  const dialog = page.getByRole('dialog').or(
    page
      .getByRole('region', { name: 'Account', exact: true })
      .getByRole('form')
      .filter({ hasNot: page.locator('[name=password]') }),
  )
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
  await mode.selectOption('branded')
  const methods = panel.getByRole('button', { name: /^(Sign in|Use passkey)/ })
  await expect(methods).toHaveText([
    'Sign in',
    'Use passkey',
    'Sign in with Google',
    'Sign in with GitHub',
    'Sign in with Microsoft',
  ])
  const sizes = await methods.evaluateAll((items) =>
    items.map((item) => {
      const { width, height } = item.getBoundingClientRect()
      return { width, height }
    }),
  )
  for (const size of sizes) expect(size).toEqual(sizes[0])
  await mode.selectOption('kinds')
  await expect(button('Sign in with Google').locator('img').first()).toBeAttached()
  await page.locator('#account-language').selectOption('de-DE')
  await expect(page.getByRole('button', { name: 'Mit Google anmelden' })).toBeVisible()
  await page.locator('#account-language').selectOption('en-US')
  await mode.selectOption('legacy')
  await expect(button('Sign in with Example ID')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  for (const kind of ['providerOnly', 'passkeyOnly', 'empty']) {
    await mode.selectOption(kind)
    await expect(panel.getByRole('button')).toHaveCount(kind === 'empty' ? 0 : 1)
    await expect(panel.getByText('or', { exact: true })).toHaveCount(0)
    await expect(panel.getByRole('form')).toHaveCount(0)
  }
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
  const username = panel.getByLabel('Email', { exact: true })
  const secret = panel.getByLabel('Password', { exact: true })
  await expect(username).toHaveAttribute('autocomplete', 'username')
  await expect(secret).toHaveAttribute('autocomplete', 'current-password')
  await username.fill('reader@example.com')
  await secret.press('Enter')
  await expect(username).toHaveValue('reader@example.com')
  await expect(panel.getByRole('status')).toHaveText('Check the required fields.')
  await expect(secret).toBeFocused()
  await secret.fill('invalid')
  await secret.press('Enter')
  await expect(panel.getByRole('status')).toHaveText('Check your credentials and try again.')
  await expect(username).toHaveValue('reader@example.com')
  await expect(secret).toBeFocused()
  await expect(secret).toHaveValue('')
  await secret.fill('demo-password')
  await secret.press('Enter')
  await expect(panel.getByRole('heading')).toHaveText('Finish sign-in')
  await expect(dialog.getByRole('textbox').first()).toBeFocused()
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
  await button('Use passkey').click()
  const unlink = 'Unlink provider Example ID · reader@example.com'
  await open(unlink + ' · second')
  await expect(dialog).toContainText('Example ID · reader@example.com · second')
  await expect(dialog.getByRole('button', { name: 'Example ID' })).toHaveCount(0)
  await expect(dialog.getByRole('combobox')).toHaveCount(0)
  await submit('Unlink provider')
  await submit('Confirm with passkey')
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
  await mode.selectOption('branded')
  const starts = requests.getByText('POST sessions/oidc/start', { exact: true })
  const passwords = requests.getByText('POST sessions', { exact: true })
  const beforeStart = await starts.count()
  const beforePassword = await passwords.count()
  await button('Sign in with Google').evaluate((element) => {
    const button = element as HTMLButtonElement
    button.click()
    button.click()
  })
  await expect(panel.getByRole('heading')).toHaveText('Finish sign-in')
  await expect(starts).toHaveCount(beforeStart + 1)
  await expect(passwords).toHaveCount(beforePassword)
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
  await expect(dialog.getByRole('combobox')).toHaveCount(0)
  await submit('Remove passkey')
  await button('Link provider Example ID').click()
  await open(unlink + ' · sample')
  await expect(dialog.getByRole('combobox')).toHaveCount(0)
  await submit('Unlink provider')
  await open('Change password')
  await password()
  await submit('Change password')
  await expect(button('Sign in')).toBeVisible()
  await button('Use passkey').click()
  await logout()
  await button('Sign in with Example ID').click()
  await submit('Recovery code')
  await dialog.getByLabel('Recovery code').fill('abcde-23456')
  await submit('Finish sign-in')
  await open('Delete account')
  await close()
  await expect(page.locator('details').filter({ hasText: 'Demo requests' })).not.toContainText(
    'POST accounts/current/deletion',
  )
  await open('Delete account')
  await submit('Delete account')
  await submit('Confirm with password')
  await dialog.getByLabel('Current password').fill('invalid')
  await submit('Confirm with password')
  await expect(dialog.getByRole('status')).toHaveText('Check your credentials and try again.')
  await dialog.getByLabel('Current password').fill('demo-password')
  await submit('Confirm with password')
  await expect(panel.getByRole('status')).toHaveText('Account disabled. Cleanup is pending.')
  await expect(button('Profile')).toHaveCount(0)
  await signup()
  await run('Add passkey')
  await open('Delete account')
  await submit('Delete account')
  await submit('Confirm with passkey')
  await expect(panel.getByRole('status')).toHaveText('Account disabled. Cleanup is pending.')
  await signup()
  await button('Link provider Example ID').click()
  await open('Delete account')
  await submit('Delete account')
  await submit('Sign in with Example ID')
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
    await button('Use passkey').click()
    await expect(panel.getByRole('status')).toHaveText(
      scenario === 'cancel'
        ? 'You canceled the request.'
        : 'This method is unavailable in your browser.',
    )
    await close()
  }
  await mode.selectOption('cancel')
  await button('Sign in with Example ID').click()
  await expect(panel.getByRole('status')).toHaveText('You canceled the request.')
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
  await submit('Confirm with password')
  await dialog.getByLabel('Current password').fill('demo-password')
  await submit('Confirm with password')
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
  await page.getByRole('menuitemradio', { name: 'Deutsch', exact: true }).click()
  await expect(page.getByLabel('Anzeigename')).toBeVisible()
  await page.getByRole('button', { name: 'Bestätigungsmail senden' }).click()
  await submit('Bestätigungsmail senden')
  await expect(dialog.getByRole('status')).toHaveText(
    'Die Anfrage ist fehlgeschlagen. Versuche es erneut.',
  )
  await close()
  const reloadInGerman = async () => {
    await waitForScripts(page)
    await page.reload({ waitUntil: 'networkidle' })
    await expect(page.getByRole('button', { name: 'Anmelden', exact: true })).toBeVisible()
    await waitForScripts(page)
  }
  await reloadInGerman()
  await page.evaluate(() => localStorage.removeItem('ui-locale'))
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'languages', { value: ['de-AT'], configurable: true }),
  )
  await reloadInGerman()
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
  await page.locator('#account-language').selectOption('de-DE')
  await expect(page.getByRole('button', { name: 'Anmelden', exact: true })).toBeVisible()
}

export async function checkAccountKeyboard(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  const key = (value: string) => page.keyboard.press(value)
  await button('Create account').focus()
  await key('Enter')
  await expect(page.getByRole('form', { name: 'Create account' }).getByLabel('Email')).toBeFocused()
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
  await expect(dialog.getByRole('combobox')).toHaveCount(0)
  const remove = dialog.getByRole('button', { name: 'Delete account' })
  await remove.press('Enter')
  await expect(button('Confirm with password')).toBeFocused()
  await key('Tab')
  await expect(button('Cancel')).toBeFocused()
  await key('Escape')
  await expect(remove).toBeFocused()
  await key('Enter')
  await expect(button('Confirm with password')).toBeFocused()
  await key('Enter')
  await expect(dialog.getByLabel('Current password')).toBeFocused()
  await page.keyboard.type('invalid')
  await key('Enter')
  await expect(dialog.getByRole('status')).toHaveText('Check your credentials and try again.')
  await key('Escape')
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

// The provider and registered callback are separate documents. Only the result
// endpoint sees the attempt from this tab and the browser's HttpOnly cookie.
export async function checkProvider(page: Page, origin: string) {
  const storedProofs = await observeStorage(page)
  const home = origin + '/custom'
  const landing = origin + '/provider-return'
  const callback = origin + '/demo/auth/v1/oidc/demo/callback'
  const secret = 'a'.repeat(43)
  const log: string[] = []
  page.on('console', (message) => log.push(message.text()))
  page.on('pageerror', (error) => log.push('exception ' + error.message))
  page.on('request', (request) => log.push(request.url()))
  let scenario = 'login'
  let starts = 0
  let reads = 0
  let rejectedLinks = 0
  let attempt = ''
  let operation: string | undefined
  let apple = false
  const methods: string[] = []
  const failures: string[] = []
  await page.goto(home)
  await page.getByLabel('Account demo').selectOption('redirect')
  await page.getByRole('button', { name: 'Sign in with Example ID' }).click()
  await page.getByRole('button', { name: 'Decline' }).click({ timeout: 8000 })
  await expect(page.getByText('You canceled the request.')).toBeVisible()
  await page.context().addCookies([{ url: origin, name: 'demo-server', value: 'yes' }])
  await page.route('https://provider.invalid/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<form action="${callback}" method="${apple ? 'post' : 'get'}"><button>Approve</button></form>`,
    }),
  )
  await page.route('**/demo/auth/v1/**', async (route) => {
    const request = route.request()
    const headers = await request.allHeaders()
    if (request.url() === callback || request.url() === callback + '?') {
      methods.push(request.method())
      return route.fulfill({
        contentType: 'text/html',
        body: `<script>location.replace('/provider-return?marker=1#remove')</script>`,
      })
    }
    const body = request.postDataJSON()
    if (request.url().endsWith('/start')) {
      if (
        ['failedChain', 'chained'].includes(scenario) &&
        request.url().endsWith('/current/oidc/start') &&
        !body.challenge
      )
        return route.fulfill({ status: 403, json: { code: 'fresh_authentication_required' } })
      if (scenario === 'failedChain' && request.url().endsWith('/current/oidc/start')) {
        rejectedLinks++
        if (body.challenge !== secret) failures.push('missing proof')
        return route.fulfill({ status: 429, json: { code: 'limited' } })
      }
      starts++
      if (body.redirect !== true || body.provider !== 'demo') failures.push('start')
      if (
        scenario === 'chained' &&
        request.url().endsWith('/current/oidc/start') &&
        body.challenge !== secret
      )
        failures.push('missing proof')
      operation = body.operation
      attempt = '01942ae0-65ad-7111-8111-' + String(starts).padStart(12, '0')
      return route.fulfill({
        json: { authorization_url: 'https://provider.invalid/', attempt_id: attempt },
        headers: { 'Set-Cookie': 'binding=' + starts + '; HttpOnly; SameSite=Lax; Path=/' },
      })
    }
    reads++
    if (!headers.cookie?.includes('binding=' + starts) || body.attempt_id !== attempt || !attempt) {
      if (scenario !== 'superseded') failures.push('binding')
      return route.fulfill({ status: 410, json: { code: 'oidc_stale' } })
    }
    attempt = ''
    if (
      ['credential', 'deletion', 'link', 'chained'].includes(scenario) &&
      !headers['x-csrf-token']
    )
      failures.push('csrf')
    if (scenario === 'refused' || scenario === 'stale')
      return route.fulfill({
        status: scenario === 'stale' ? 410 : 403,
        json: { code: 'oidc_' + scenario, detail: 'private refusal' },
      })
    const responseHeaders: Record<string, string> = scenario.startsWith('retry')
      ? { 'Demo-Fail-Read': 'once' }
      : {}
    if (scenario.startsWith('after')) responseHeaders['Demo-Fail-Read'] = 'after-write'
    if (['signup', 'direct', 'retry', 'otherAccount'].includes(scenario))
      return route.fulfill({
        headers: responseHeaders,
        json: {
          id: scenario === 'otherAccount' ? 'other' : '01945000-1234-7001-8000-012345678901',
          email: 'reader@example.com',
        },
      })
    if (
      ['link', 'retryLink', 'missingIdentity'].includes(scenario) ||
      (scenario === 'chained' && !operation)
    )
      return route.fulfill({ status: 204, headers: responseHeaders })
    return route.fulfill({
      status: 202,
      headers: responseHeaders,
      json: {
        kind: operation
          ? 'credential'
          : ['retryChallenge', 'afterLogin'].includes(scenario)
            ? 'login'
            : scenario,
        operation,
        challenge: secret,
        expires_at: new Date(Date.now() + 60000).toISOString(),
      },
    })
  })
  const panel = page.getByRole('region', { name: 'Account', exact: true })
  const dialog = page
    .getByRole('dialog')
    .or(panel.getByRole('form', { name: /Create account|Finish sign-in/ }))
  const button = (name: string) => panel.getByRole('button', { name, exact: true })
  const submit = (name: string) => dialog.getByRole('button', { name, exact: true }).click()
  const approve = async () => {
    const before = reads
    await page.getByText('Approve', { exact: true }).click()
    await expect.poll(() => reads).toBe(before + 1)
    await expect(page).not.toHaveURL(/marker/)
    expect(await page.evaluate(() => document.cookie)).not.toContain('binding')
  }
  const clean = async () => {
    const contents = await page.evaluate(() =>
      JSON.stringify([
        history.state,
        sessionStorage,
        localStorage,
        location.href,
        document.querySelector('details:last-of-type')?.textContent,
      ]),
    )
    for (const value of [secret, 'demo-once', 'demo-password', 'private refusal', 'abcde-23456'])
      expect(contents + log.join(' ')).not.toContain(value)
    expect(contents).not.toContain('accounts:provider:')
    expect(failures).toEqual([])
  }
  const start = async () => {
    await page.goto(home)
    await page.getByLabel('Account demo').selectOption('redirect')
    await button('Sign in with Example ID').click()
  }
  for (const [flow, message] of [
    ['refused', 'You canceled the request.'],
    ['stale', 'This request expired. Start again.'],
    ['wrong', 'Request failed. Try again.'],
  ] as const) {
    scenario = flow
    await start()
    await approve()
    await expect(panel.getByRole('status')).toHaveText(message)
    await clean()
    await button('Try again').click()
    await expect(page).toHaveURL(home)
  }
  await page.getByLabel('Account demo').selectOption('redirect')
  const unlink = button('Unlink provider Example ID · reader@example.com · sample')
  await button('Create account').click()
  await dialog.getByLabel('Email', { exact: true }).fill('reader@example.com')
  await dialog.getByLabel('New password').fill('demo-password')
  await submit('Create account')
  await expect(button('Profile')).toBeVisible()
  await expect(unlink).toHaveCount(0)
  for (const flow of ['refused', 'link']) {
    scenario = flow
    await button('Link provider Example ID').click()
    await approve()
    if (flow === 'refused') {
      await expect(panel.getByRole('status')).toHaveText('You canceled the request.')
      await button('Try again').click()
    }
    await expect(page).toHaveURL(home)
    await expect(button('Profile')).toBeVisible()
    await expect(unlink).toHaveCount(flow === 'link' ? 1 : 0)
    await clean()
  }
  await page.evaluate(() => sessionStorage.clear())
  const key = 'accounts:provider:/demo/auth'
  const context = {
    path: '/provider-return',
    action: 'provider',
    flow: 'login',
    target: 'demo',
    attempt: '01942ae0-65ad-7111-8111-123456789abc',
    expires: Date.now() + 240000,
  }
  const seed = async (record: object, mode = 'login', suffix = '') => {
    await page.evaluate(
      ({ key, record, mode }) => {
        sessionStorage.setItem('demo-flow', mode)
        sessionStorage.setItem(key, JSON.stringify(record))
      },
      { key, record, mode },
    )
    await page.goto(landing + suffix)
  }
  for (const destination of [
    '//example.com',
    '/\\example.com',
    'https://user@example.com',
    '/a/..//example.com',
    '/provider-return',
    '/%2fexample.com',
  ]) {
    await seed({ ...context, destination })
    await expect(panel.getByRole('status')).toHaveText('Request failed. Try again.')
    await button('Try again').click()
    await expect(page).toHaveURL(landing)
    await clean()
  }
  await seed({ ...context, expires: Date.now() - 1 })
  await expect(panel.getByRole('status')).toHaveText('This request expired. Start again.')
  await clean()
  expect(reads).toBe(starts)
  await page.evaluate(() => sessionStorage.clear())
  const mismatches = [
    { flow: 'otherAccount', record: context },
    {
      flow: 'missingIdentity',
      record: {
        ...context,
        flow: 'link',
        action: 'link_oidc',
        account: '01945000-1234-7001-8000-012345678901',
      },
    },
    { flow: 'login', record: context },
    {
      flow: 'credential',
      record: { ...context, flow: 'verify', action: 'change_password', account: 'other' },
    },
  ]
  for (const { flow, record } of mismatches) {
    scenario = flow
    attempt = context.attempt
    const before = reads
    const previousStarts = starts
    operation = record.flow === 'verify' ? record.action : undefined
    await seed({ ...record, destination: '/custom' }, 'active')
    const requests = page.locator('details').filter({ hasText: 'Demo requests' })
    for (const count of [1, 2]) {
      await expect(panel.getByRole('status')).toHaveText(
        flow === 'missingIdentity'
          ? 'Request failed. Try again.'
          : 'This request expired. Start again.',
      )
      await expect(requests.getByText('GET sessions/current', { exact: true })).toHaveCount(count)
      await expect(requests).toContainText('Sessions 0')
      await expect(requests.getByText(/^POST /)).toHaveCount(1)
      await expect(page).toHaveURL(landing)
      expect(reads).toBe(before + 1)
      expect(starts).toBe(previousStarts)
      if (count === 1) await button('Try again').click()
    }
    await clean()
  }
  scenario = 'direct'
  attempt = context.attempt
  const beforeDirect = reads
  await seed(context, 'blocked', '?marker=1')
  await expect(page.locator('main output')).toHaveText([
    'false',
    'Request failed. Try again.',
    'This request expired. Start again.',
  ])
  expect(reads).toBe(beforeDirect)
  await clean()
  await seed(context, 'direct')
  await expect(page.locator('main output')).toHaveText([
    'false',
    '',
    'This request expired. Start again.',
  ])
  expect(reads).toBe(beforeDirect + 1)
  await clean()
  await page.evaluate(() => sessionStorage.clear())
  scenario = 'retryChallenge'
  await start()
  await approve()
  await expect(panel.getByRole('button')).toHaveCount(1)
  await button('Try again').click()
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(home)
  scenario = 'superseded'
  await start()
  await expect(page.getByText('Approve', { exact: true })).toBeVisible()
  const competing = await page.context().newPage()
  await competing.route(home, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<p>Second tab</p>',
      headers: { 'Set-Cookie': 'binding=newer; HttpOnly; SameSite=Lax; Path=/' },
    }),
  )
  await competing.goto(home)
  expect(await competing.evaluate((key) => sessionStorage.getItem(key), key)).toBeNull()
  await competing.close()
  await approve()
  await expect(panel.getByRole('status')).toHaveText('This request expired. Start again.')
  await clean()
  scenario = 'login'
  apple = true
  await start()
  await approve()
  await expect(page).toHaveURL(landing)
  await submit('Recovery code')
  await dialog.getByLabel('Recovery code').fill('abcde-23456')
  await submit('Finish sign-in')
  await expect(page).toHaveURL(home)
  await expect(button('Profile')).toBeVisible()
  await clean()
  apple = false
  for (const flow of ['link', 'failedChain', 'chained', 'deletion', 'credential']) {
    scenario = flow
    const action =
      flow === 'credential'
        ? 'Change password'
        : flow === 'deletion'
          ? 'Delete account'
          : 'Link provider'
    await button(action === 'Link provider' ? action + ' Example ID' : action).click()
    if (flow === 'credential') {
      await dialog.getByLabel('New password').fill('replacement-password')
      await submit(action)
    }
    if (flow === 'deletion') await submit('Delete account')
    if (flow !== 'link') await submit('Sign in with Example ID')
    await approve()
    if (flow !== 'link') {
      await expect(dialog.getByRole('heading')).toHaveText(action)
      await expect(dialog.getByRole('combobox')).toHaveCount(0)
      await clean()
      if (flow === 'deletion') {
        await expect(dialog.getByLabel('Current password')).toHaveCount(0)
        await expect(page.locator('details')).not.toContainText('POST accounts/current/deletion')
        await submit('Send link')
        await expect(page).toHaveURL(home)
        await button('Withdraw request').click()
        await expect(button('Delete account')).toBeVisible()
      } else {
        if (flow === 'credential') {
          await expect(dialog.getByLabel('New password')).toHaveValue('')
          await submit(action)
          await expect(dialog.getByRole('status')).toHaveText('Check the required fields.')
          await dialog.getByLabel('New password').fill('replacement-password')
          await dialog.getByRole('textbox', { name: 'Authenticator code' }).first().focus()
          await page.keyboard.type('123456')
        }
        await submit(action)
        if (flow === 'chained') await approve()
        if (flow === 'failedChain') {
          await expect(panel.getByRole('status')).toHaveText('Request failed. Try again.')
          expect(rejectedLinks).toBe(1)
          await button('Try again').click()
        }
      }
    }
    await expect(page).toHaveURL(home)
    await clean()
  }
  scenario = 'credential'
  operation = 'unlink_oidc'
  await page.evaluate(() => sessionStorage.setItem('demo-linked', 'yes'))
  const tenant = 'https://login.microsoftonline.com/01945000-1234-7001-8000-012345678901/v2.0'
  const staleIdentities = [
    ['other', 'sample', tenant],
    ['01945000-1234-7001-8000-012345678901', 'missing', tenant],
    ['01945000-1234-7001-8000-012345678901', 'sample', 'https://other.invalid'],
  ]
  for (const [account, subject, issuer] of staleIdentities) {
    attempt = context.attempt
    await seed(
      { ...context, flow: 'verify', action: operation, account, subject, issuer },
      operation,
    )
    await expect(panel.getByRole('status')).toHaveText('This request expired. Start again.')
    await expect(dialog).toHaveCount(0)
    const displayName = panel.getByLabel('Display name', { exact: true })
    await expect(button('Profile')).toHaveCount(0)
    await expect(displayName).toHaveCount(0)
    await button('Try again').click()
    if (account === 'other') {
      await expect(panel.getByRole('status')).toHaveText('This request expired. Start again.')
      await expect(displayName).toHaveCount(0)
    } else await expect(displayName).toBeVisible()
    await clean()
  }
  await page.evaluate(() => {
    sessionStorage.removeItem('demo-linked')
    sessionStorage.removeItem('demo-flow')
  })
  const retryRefresh = async () => {
    await expect(panel.getByRole('status')).toHaveText('Request failed. Try again.')
    await button('Try again').click()
    await expect(page).toHaveURL(home)
    await expect(button('Profile')).toBeVisible()
    await clean()
  }
  scenario = 'retry'
  await start()
  await approve()
  await retryRefresh()
  scenario = 'retryLink'
  await button('Link provider Example ID').click()
  await approve()
  await retryRefresh()
  await page.evaluate(() => sessionStorage.removeItem('demo-flow'))
  scenario = 'afterLogin'
  await start()
  await approve()
  await submit('Recovery code')
  await dialog.getByLabel('Recovery code').fill('abcde-23456')
  await submit('Finish sign-in')
  await retryRefresh()
  scenario = 'afterKey'
  const fillKey = async () => {
    await dialog.getByLabel('Key name').fill('Reports')
    await dialog.getByLabel('Scope').fill('read')
    await submit('Create API key')
  }
  await button('Create API key').click()
  await fillKey()
  await submit('Sign in with Example ID')
  await approve()
  await fillKey()
  await expect(page.getByText('Request failed. Try again.', { exact: true })).toHaveCount(1)
  await expect(dialog).toContainText('demo-once')
  await expect(page).toHaveURL(landing)
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(home)
  await expect(dialog).toHaveCount(0)
  await clean()
  scenario = 'afterUnlink'
  await unlink.click()
  await submit('Unlink provider')
  await submit('Sign in with Example ID')
  await approve()
  await submit('Unlink provider')
  await retryRefresh()
  await expect(unlink).toHaveCount(0)
  await page.evaluate(() => sessionStorage.removeItem('demo-flow'))
  scenario = 'signup'
  await start()
  await approve()
  await expect(page).toHaveURL(home)
  await expect(button('Profile')).toBeVisible()
  await page.goto(landing)
  await expect(button('Profile')).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(home)
  await page.goForward()
  await expect(page).toHaveURL(landing)
  await expect(button('Profile')).toBeVisible()
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await expect(page).toHaveURL(landing)
  await expect(button('Profile')).toBeVisible()
  await expect(dialog).toHaveCount(0)
  expect(methods).toContain('POST')
  expect(methods).toContain('GET')
  expect(storedProofs).toEqual([])
  expect(reads).toBe(starts + 1 + staleIdentities.length + mismatches.length)
  expect(log.filter((entry) => entry.startsWith('exception '))).toEqual([])
  await clean()
}

export async function checkInvitations(page: Page) {
  const mode = page.getByLabel('Account demo')
  const language = page.getByLabel('English / Deutsch', { exact: true })
  const dialog = page
    .getByRole('dialog')
    .or(page.getByRole('region', { name: /^(Account|Konto)$/ }).getByRole('form'))
  const requests = (route: string) => page.getByText(route, { exact: true })
  for (const labels of [english, german]) {
    await language.selectOption(labels === english ? 'en-US' : 'de-DE')
    const panel = page.getByRole('region', { name: labels.account, exact: true })
    const button = (name: string) => panel.getByRole('button', { name, exact: true })
    const text = (name: string) => panel.getByText(name, { exact: true })
    const a = labels.access!
    const l = labels.invitations!
    const submit = (name: string) => dialog.getByRole('button', { name, exact: true }).click()
    const profile = button(labels.profile)
    await mode.selectOption('mailOnly')
    await expect(button(a.mailRequest)).toBeVisible()
    await expect(button(labels.login)).toHaveCount(0)
    for (const name of ['reader', 'unknown']) {
      await button(a.mailRequest).click()
      await dialog.getByLabel(labels.email, { exact: true }).fill(name + '@example.com')
      await submit(a.mailRequest)
      await expect(text(a.inbox)).toBeVisible()
    }
    await mode.selectOption('mailMixed')
    await expect(button(a.mailRequest)).toBeVisible()
    await expect(button(labels.login)).toBeVisible()
    await mode.selectOption('legacy')
    await expect(button(labels.signup)).toBeVisible()
    await expect(button(a.mailRequest)).toHaveCount(0)
    for (const value of ['mailInvalid', 'mailExpired', 'mailReused', 'mailSuperseded']) {
      await mode.selectOption(value)
      await button(a.mailLogin).click()
      await expect(text(a.invalidMail)).toBeVisible()
      await expect(button(a.mailLogin)).toHaveCount(0)
    }
    for (const recovery of [true, false]) {
      await mode.selectOption('mailLogin')
      await mode.selectOption('mailFactor')
      await button(a.mailLogin).click()
      if (recovery) {
        await submit(labels.recovery)
        await dialog.getByLabel(labels.recovery).fill('abcde-23456')
      } else {
        await dialog.getByRole('textbox', { name: labels.otp }).first().focus()
        await page.keyboard.type('123456')
      }
      await submit(labels.complete)
      await expect(profile).toBeVisible()
    }
    for (const value of ['closed', 'invitationOnly', 'inviteClosed']) {
      await mode.selectOption(value)
      await expect(text(value === 'invitationOnly' ? a.invitation_only : a.closed)).toBeVisible()
      await expect(button(labels.signup)).toHaveCount(0)
      await expect(button(labels.login)).toBeVisible()
    }
    for (const status of ['invalid', 'expired', 'revoked', 'exhausted'] as const) {
      await mode.selectOption('invite' + status[0]!.toUpperCase() + status.slice(1))
      await expect(text(l[status])).toBeVisible()
      await expect(panel).not.toContainText('Alex')
      await expect(panel).not.toContainText('@example.com')
      await expect(button(l.accept)).toHaveCount(0)
    }
    await mode.selectOption('inviteRetry')
    await button(labels.retry).click()
    await expect(text(labels.error)).toBeVisible()
    await button(labels.retry).click()
    await expect(text(l.open)).toBeVisible()
    await mode.selectOption('inviteMismatch')
    await expect(text(l.mismatch)).toBeVisible()
    await expect(button(l.accept)).toHaveCount(0)
    await button(l.switchAccount).click()
    await expect(button(labels.login)).toBeVisible()
    if (labels === german) await language.selectOption('de-AT')
    const mailLocale = labels === german ? 'de' : 'en'
    await mode.selectOption('inviteProof')
    await button(l.request).click()
    await expect(text(a.inbox)).toBeVisible()
    await expect(requests('POST invitations/confirmations locale=' + mailLocale)).toHaveCount(1)
    await panel.getByLabel(l.proof).fill('c'.repeat(43))
    await button(l.apply).click()
    await button(l.accept).click()
    await expect(text(l.accepted)).toBeVisible()
    await mode.selectOption('invite')
    await button(labels.signup).click()
    await expect(dialog).toContainText(a.combined)
    await dialog.getByLabel(labels.email).fill('reader@example.com')
    await dialog.getByLabel(labels.newPassword).fill('demo-password')
    await submit(labels.signup)
    await expect(text(l.accepted)).toBeVisible()
    await mode.selectOption('inviteOpen')
    await expect(text(l.open)).toBeVisible()
    await button(labels.provider.replace('{provider}', 'Example ID')).click()
    await submit(labels.recovery)
    await dialog.getByLabel(labels.recovery).fill('abcde-23456')
    await submit(labels.complete)
    await button(l.accept).click()
    await expect(text(l.accepted)).toBeVisible()
    await mode.selectOption('invite')
    for (const address of ['typo@example.com', 'reader@example.com']) {
      await button(a.mailRequest).click()
      await dialog.getByLabel(labels.email).fill(address)
      await submit(a.mailRequest)
      await expect(text(a.inbox)).toBeVisible()
      await expect(text(l.open)).toBeVisible()
    }
    await dialog.getByLabel(labels.email).fill('reader@example.com')
    await dialog.getByLabel(labels.password).fill('demo-password')
    await submit(labels.login)
    await submit(labels.recovery)
    await dialog.getByLabel(labels.recovery).fill('abcde-23456')
    await submit(labels.complete)
    await button(l.accept).click()
    await expect(text(l.accepted)).toBeVisible()
    await mode.selectOption('inviteProviderNew')
    await expect(text(l.open)).toBeVisible()
    await button(labels.provider.replace('{provider}', 'Example ID')).click()
    await expect(text(l.accepted)).toBeVisible()
    await expect(button(l.accept)).toHaveCount(0)
    await mode.selectOption('mailResume')
    await button(a.mailLogin).click()
    await button(l.accept).click()
    await expect(text(l.accepted)).toBeVisible()
    await mode.selectOption('manageDenied')
    await expect(text(l.denied)).toBeVisible()
    await expect(button(l.create)).toHaveCount(0)
    await mode.selectOption('manageRetry')
    await button(labels.retry).click()
    await expect(text(labels.error)).toBeVisible()
    await button(labels.retry).click()
    await expect(text(l.empty)).toBeVisible()
    const expires = panel.getByLabel(l.expires, { exact: true })
    await expires.fill('2020-01-02T10:00')
    await button(l.create).click()
    await expect(text(labels.invalidInput)).toBeVisible()
    await expires.fill('2035-01-02T10:00')
    await panel.getByLabel(l.purpose).selectOption('1')
    await button(l.create).click()
    await expect(panel.getByRole('time')).toHaveAttribute(
      'datetime',
      await page.evaluate(() => new Date('2035-01-02T10:00').toISOString()),
    )
    await page.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async () => {
            throw new Error()
          },
        },
      }),
    )
    await button(l.copy).click()
    await expect(text(l.copyFailed)).toBeVisible()
    await page.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (value: string) => {
            if (!value.startsWith('https://example.com/invite#')) throw new Error()
          },
        },
      }),
    )
    await button(l.copy).click()
    await expect(text(l.copied)).toBeVisible()
    await panel.getByRole('button', { name: new RegExp('^' + l.revoke) }).click()
    await expect(text(l.empty)).toBeVisible()
    await expect(button(l.copy)).toHaveCount(0)
    await panel.getByLabel(l.delivery).selectOption('mail')
    await panel.getByLabel(labels.email, { exact: true }).fill('friend@example.com')
    await button(l.mail).click()
    await expect(text(l.sent)).toBeVisible()
    await expect(requests('POST invitations locale=' + mailLocale)).toHaveCount(2)
    await expect(button(l.copy)).toHaveCount(0)
    await mode.selectOption('manageLoss')
    await expires.fill('2035-01-02T10:00')
    await button(l.create).click()
    await expect(text(l.denied)).toBeVisible()
    await expect(button(l.copy)).toHaveCount(0)
    await mode.selectOption('manageSlow')
    await expect(panel.getByRole('region', { name: l.manage }).getByRole('status')).toHaveText(
      labels.pending,
    )
    await mode.selectOption('manage')
    await expect(text(l.empty)).toBeVisible()
    await expect(button(l.create)).toBeEnabled()
    const list = panel.getByRole('region', { name: l.manage })
    const rows = list.getByRole('listitem')
    const revoke = list.getByRole('button', { name: new RegExp('^' + l.revoke) })
    const member = labels === english ? 'Member' : 'Mitglied'
    const linkId = '01945000-1234-7001-8000-012345678903'
    const friend = 'friend@example.com'
    for (const example of ['manageScope', 'manageScopeRevoke', 'manageScopeRead']) {
      await mode.selectOption(example)
      await expect(rows).toHaveCount(2)
      await expect(rows.first()).toContainText(friend)
      await expect(rows.first().getByText('Admin', { exact: true })).toBeVisible()
      await expect(rows.last()).toContainText(linkId)
      await expect(rows.last().getByText(member, { exact: true })).toBeVisible()
      if (example !== 'manageScope') await expect(list.locator('form')).toHaveCount(0)
      if (example === 'manageScopeRead') {
        await expect(revoke).toHaveCount(0)
        continue
      }
      await expect(revoke).toHaveCount(2)
      await expect(revoke.first()).toHaveAccessibleName(l.revoke + ' Team 7 ' + friend)
      if (example === 'manageScopeRevoke') {
        await revoke.first().press('Enter')
        await expect(rows).toHaveCount(1)
        await expect(rows).toContainText(linkId)
        await expect(list.getByRole('status')).toBeFocused()
        continue
      }
      await list.getByLabel(l.delivery).selectOption('mail')
      await list.getByLabel(labels.email).fill('guest@example.com')
      await list.getByLabel(l.purpose).selectOption('1')
      await expires.fill('2035-01-02T10:00')
      await button(l.mail).click()
      await expect(rows).toHaveCount(3)
      await expect(rows.last()).toContainText('guest@example.com')
      await expect(rows.last().getByText('Admin', { exact: true })).toBeVisible()
      await revoke.last().click()
      await expect(rows).toHaveCount(2)
      await expect(rows.first()).toContainText(friend)
      await expect(rows.last()).toContainText(linkId)
    }
    await mode.selectOption('manage')
    await list.getByLabel(l.delivery).selectOption('mail')
    await list.getByLabel(labels.email).fill(friend)
    await expires.fill('2035-01-02T10:00')
    await button(l.mail).click()
    await expect(rows).toContainText('01945000-1234-7001-8000-012345678902')
    await expect(rows).not.toContainText(friend)
    await expect(rows).not.toContainText(member)
    await expect(rows).not.toContainText('Admin')
    await mode.selectOption('closed')
    await expect(button(labels.login)).toBeVisible()
  }
  const confirmation = new URL('/custom?mail=invitation', page.url()).href
  await waitForScripts(page)
  await page.goto(confirmation + '#confirmation=' + 'c'.repeat(43), { waitUntil: 'networkidle' })
  await expect(page).toHaveURL(confirmation)
  await expect(page.getByLabel(english.invitations!.paste)).toHaveValue('c'.repeat(43))
  await expect(requests('POST invitations/accept')).toHaveCount(0)
  for (const action of ['mailLogin', 'invitation']) {
    const landing = new URL('/custom?mail=' + action + '&keep=yes', page.url()).href
    const fragment = 'z'.repeat(43)
    await waitForScripts(page)
    await page.goto(landing + '#' + fragment, { waitUntil: 'networkidle' })
    await expect(page).toHaveURL(landing)
    await expect(requests('POST invitations/accept')).toHaveCount(0)
    await expect(requests('POST email-sign-ins/confirm')).toHaveCount(0)
    if (action === 'mailLogin') {
      await page.getByRole('button', { name: english.access!.mailLogin }).click()
      await expect(requests('POST email-sign-ins/confirm')).toHaveCount(1)
      await expect(page.getByRole('button', { name: english.profile, exact: true })).toBeVisible()
    } else await expect(page.getByText(english.invitations!.open)).toBeVisible()
    await page.getByRole('link', { name: 'Forms', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Forms', level: 1 })).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(landing)
    await expect(
      page.getByText(
        action === 'mailLogin' ? english.access!.invalidMail : english.invitations!.invalid,
        { exact: true },
      ),
    ).toBeVisible()
    expect(
      await page.evaluate((value) => JSON.stringify(history.state).includes(value), fragment),
    ).toBe(false)
  }
}

export async function checkDeletion(page: Page, origin: string) {
  await waitForScripts(page)
  await page.goto(origin + '/custom', { waitUntil: 'networkidle' })
  await page.locator('#account-language').selectOption('en-US')
  const demo = page.getByLabel('Account demo')
  const dialog = page.getByRole('dialog')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const remove = button('Delete account')
  const send = button('Send link')
  const password = () => dialog.getByLabel('Current password').fill('demo-password')
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 390, height: 800 })
  await demo.selectOption('deleteFactor')
  await button('Change password').click()
  await dialog.getByLabel('New password').fill('discard-this-password')
  const history = page.locator('details').filter({ hasText: 'Demo requests' })
  const starts = history.getByText('POST accounts/current/credential-changes/oidc/start', {
    exact: true,
  })
  await dialog.getByRole('button', { name: 'Change password' }).press('Enter')
  await expect(button('Confirm with passkey')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button('Sign in with Alternate ID')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(button('Sign in with Example ID')).toBeFocused()
  await expect(starts).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(starts).toHaveCount(1)
  await expect(dialog.getByLabel('New password')).toHaveValue('')
  await expect(history.getByText(/^POST /)).toHaveCount(2)
  await expect(dialog.getByRole('button', { name: 'Recovery code' })).toBeVisible()
  await page.keyboard.press('Escape')
  expect(Object.keys(deletionGerman).sort()).toEqual(Object.keys(deletionEnglish).sort())
  await page.locator('#account-language').selectOption('de-DE')
  await button(german.deletion).click()
  await expect(dialog).toContainText(deletionGerman.byMail)
  await expect(button(deletionGerman.request)).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator('#account-language').selectOption('en-US')
  await demo.selectOption('deleteMissing')
  await expect(button('Profile')).toBeVisible()
  await expect(remove).toHaveCount(0)
  await demo.selectOption('deleteBlocked')
  await expect(page.getByText('Transfer ownership first.', { exact: true })).toBeVisible()
  await expect(remove).toHaveCount(0)
  await demo.selectOption('deleteMail')
  await button('Send confirmation email').click()
  await dialog.getByRole('button', { name: 'Send confirmation email' }).click()
  await expect(page.getByText(english.success, { exact: true })).toHaveCount(1)
  for (const mode of [
    'deleteRefuse',
    'deleteChange',
    'deleteMail',
    'deleteFactor',
    'deleteMail',
    'deleteNow',
    'legacyMail',
  ]) {
    await demo.selectOption(mode)
    await remove.press('Enter')
    await expect(dialog).toHaveCount(1)
    if (mode !== 'legacyMail') {
      await expect(dialog).toContainText('All notes will be deleted.')
      await expect(dialog.getByRole('link', { name: 'Export' })).toBeVisible()
    }
    const writes = page
      .locator('details')
      .getByText('POST accounts/current/deletion', { exact: true })
    const before = await writes.count()
    const now = mode === 'deleteNow' || mode === 'legacyMail'
    if (mode === 'deleteNow') await expect(dialog).toContainText('deleted at once')
    if (!now) await expect(dialog).toContainText('You get an email')
    await (now ? dialog.getByRole('button', { name: 'Delete account' }) : send).press('Enter')
    if (mode === 'deleteMail') await button('Confirm with passkey').click()
    else {
      await button('Confirm with password').click()
      await password()
      if (mode === 'deleteFactor') {
        await dialog.getByRole('textbox', { name: 'Authenticator code' }).first().focus()
        await page.keyboard.type('123456')
      }
      await button('Confirm with password').click()
    }
    if (mode === 'deleteRefuse' || mode === 'deleteChange') {
      await expect(dialog.getByRole('status')).toContainText(
        mode === 'deleteRefuse' ? 'Transfer ownership' : 'works differently',
      )
      if (mode === 'deleteChange') {
        await expect(dialog).toContainText('deleted at once')
        await expect(writes).toHaveCount(before)
      }
      await page.keyboard.press('Escape')
      continue
    }
    await expect(dialog).toHaveCount(0)
    if (now) {
      if (mode === 'legacyMail')
        await expect(page.getByText(english.success, { exact: true })).toBeVisible()
      await expect(button(mode === 'deleteNow' ? 'Sign in' : 'Profile')).toBeVisible()
      continue
    }
    const waiting = page
      .getByRole('status')
      .filter({ hasText: 'We sent an email to reader@example.com' })
    await expect(waiting).toBeFocused()
    await button('Reload profile').click()
    await expect(waiting).toBeVisible()
    if (mode === 'deleteFactor') {
      await button('Withdraw request').press('Enter')
      await expect(waiting).toContainText(english.error)
    }
    await button('Withdraw request').press('Enter')
    await expect(page.getByText(deletionEnglish.withdrawn, { exact: true })).toHaveCount(1)
    await expect(remove).toBeVisible()
  }
  await expect(page.locator('details').filter({ hasText: 'Demo requests' })).not.toContainText(
    'demo-password',
  )
  let visit = 0
  const open = async (token: string) => {
    await waitForScripts(page)
    await page.goto(origin + '/account-deletion?visit=' + ++visit + '#' + token, {
      waitUntil: 'networkidle',
    })
    expect(new URL(page.url()).hash).toBe('')
  }
  const confirm = button('Delete account for good')
  for (const token of ['', 'bad', ...['d', 'e', 'f', 'g', 'h'].map((x) => x.repeat(43))]) {
    await open(token)
    await expect(page.getByRole('main')).toContainText('no longer works')
    await expect(confirm).toHaveCount(0)
  }
  await open('b'.repeat(43))
  await confirm.click()
  await expect(page.getByRole('main')).toContainText('Transfer ownership first.')
  await expect(confirm).toBeEnabled()
  await open('c'.repeat(43))
  await button('Try again').click()
  await expect(confirm).toBeVisible()
  await open('a'.repeat(43))
  await expect(page.getByText('linked@example.com')).toBeVisible()
  await expect(page.locator('details')).not.toContainText('/confirm')
  await confirm.evaluate((el) => {
    el.click()
    el.click()
  })
  await expect(page.getByRole('main').getByRole('status')).toBeFocused()
  expect(
    (await page.locator('details').textContent())?.match(/account-deletions\/confirm/g),
  ).toHaveLength(1)
  await page.goBack({ waitUntil: 'networkidle' })
  await expect(page.getByText('linked@example.com')).toHaveCount(0)
  await page.goto(origin + '/account-deletion?mobile=yes#' + 'a'.repeat(43), {
    waitUntil: 'networkidle',
  })
  await expect(page.getByText('linked@example.com')).toBeVisible()
  await confirm.press('Enter')
  await expect(page.getByRole('main').getByRole('status')).toBeFocused()
  await expect(page.locator('details')).toContainText('Revoke and erase')
  await expect(page.getByText('linked@example.com')).toHaveCount(0)
  await expect(page.locator('details')).toContainText('Completed')
  await page.goto(origin + '/account-deletion?mobile=fail#' + 'a'.repeat(43), {
    waitUntil: 'networkidle',
  })
  await confirm.press('Enter')
  const statusAfterFailure = page.getByRole('main').getByRole('status')
  await expect(statusAfterFailure).toBeFocused()
  await expect(statusAfterFailure).toContainText(english.accepted)
  await expect(statusAfterFailure).toContainText(deletionEnglish.cleanupFailed)
  await expect(page.locator('body')).not.toContainText('sample-private-value')
  await expect(page.locator('details')).not.toContainText('Completed')
  await expect(page.getByText('linked@example.com')).toHaveCount(0)
  await expect(confirm).toHaveCount(0)
  await expect(page.getByRole('button', { name: english.retry })).toHaveCount(0)
  await page.keyboard.press('Enter')
  expect(
    (await page.locator('details').textContent())?.match(/account-deletions\/confirm/g),
  ).toHaveLength(1)
  await page.setViewportSize(size)
}

export async function checkEmailDeletion(page: Page, origin: string) {
  await waitForScripts(page)
  await page.goto(origin + '/custom', { waitUntil: 'networkidle' })
  await page.locator('#account-language').selectOption('en-US')
  const demo = page.getByLabel('Account demo')
  const panel = page.getByRole('region', { name: 'Account', exact: true })
  const dialog = page.getByRole('dialog')
  const inDialog = (name: string) => dialog.getByRole('button', { name, exact: true })
  const remove = panel.getByRole('button', { name: 'Delete account', exact: true })
  const again = inDialog(confirmationEnglish.signInAgain)
  const waiting = panel.getByRole('status').filter({ hasText: 'We sent an email' })
  const log = page.locator('details').filter({ hasText: 'Demo requests' })
  const entries = (text: string) => log.getByText(text, { exact: true })
  const empty = entries('Deletion proof {}')
  const requests = entries('POST accounts/current/deletion')
  const logouts = entries('DELETE sessions/current')
  const erased = entries('Revoke and erase')
  const enter = async (target: Locator) => {
    await expect(target).toBeEnabled()
    await target.press('Enter')
  }
  // Every scenario states how many requests it may add, so none can slip through unseen.
  async function expectAdded(
    action: () => Promise<void>,
    added: { requests: number; empty?: number; logouts?: number; erased?: number },
  ) {
    const counters = { requests, empty, logouts, erased }
    const names = Object.keys(counters) as (keyof typeof counters)[]
    const before = await Promise.all(names.map((name) => counters[name].count()))
    await action()
    for (const [index, name] of names.entries())
      await expect(counters[name], name).toHaveCount(before[index]! + (added[name] ?? 0))
  }
  async function open(mode: string) {
    await demo.selectOption(mode)
    await enter(remove)
    await expect(inDialog('Send link')).toBeEnabled()
  }
  const oldSignIn = async (mode: string) => {
    await open(mode)
    await enter(inDialog('Send link'))
    await expect(again).toBeFocused()
    await expect(dialog.getByRole('textbox')).toHaveCount(0)
  }

  for (const mode of ['deleteRecent', 'deleteRecentUnlinked'])
    await expectAdded(
      async () => {
        await open(mode)
        await inDialog('Send link').evaluate((element: HTMLButtonElement) => {
          for (let i = 0; i < 3; i++) element.click()
        })
        await expect(inDialog('Send link')).toBeDisabled()
        await page.keyboard.press('Enter')
        await page.keyboard.press('Escape')
        await expect(dialog).toHaveCount(1)
        await expect(waiting).toBeFocused()
        await expect(dialog).toHaveCount(0)
        await expect(panel.getByRole('button', { name: 'Profile', exact: true })).toBeVisible()
        await page.getByRole('button', { name: 'Reload profile' }).click()
        await expect(waiting).toBeVisible()
        await enter(panel.getByRole('button', { name: 'Withdraw request', exact: true }))
        await expect(panel).toContainText(deletionEnglish.withdrawn)
        await expect(remove).toBeVisible()
      },
      { requests: 1, empty: 1 },
    )

  for (const [mode, name] of [
    ['deleteOnlyPassword', confirmationEnglish.password],
    ['deleteOnlyPasskey', confirmationEnglish.passkey],
    ['deleteOnlyProvider', 'Sign in with Example ID'],
  ] as const) {
    await open(mode)
    await expectAdded(
      async () => {
        await enter(inDialog('Send link'))
        await expect(inDialog(name)).toBeFocused()
      },
      { requests: 0 },
    )
    await expectAdded(
      async () => {
        await page.keyboard.press('Enter')
        if (mode === 'deleteOnlyPassword') {
          await expect(dialog.getByLabel('Current password')).toBeFocused()
          await page.keyboard.type('demo-password')
          await page.keyboard.press('Enter')
        }
        if (mode === 'deleteOnlyProvider') await enter(inDialog('Send link'))
        await expect(waiting).toBeFocused()
      },
      { requests: 1 },
    )
  }

  for (const mode of ['deleteRecentAppears', 'deleteRecentPending', 'deleteRecentChange'])
    await expectAdded(
      async () => {
        await open(mode)
        await enter(inDialog('Send link'))
        if (mode === 'deleteRecentPending') {
          await expect(dialog).toHaveCount(0)
          await expect(waiting).toBeVisible()
        } else {
          await expect(dialog.getByRole('status')).toHaveText(deletionEnglish.changed)
          if (mode === 'deleteRecentAppears') {
            await enter(inDialog('Send link'))
            await expect(inDialog(confirmationEnglish.password)).toBeFocused()
            await page.keyboard.press('Escape')
          } else {
            await expect(dialog).toContainText(deletionEnglish.atOnce)
            await enter(inDialog('Delete account'))
            await expect(dialog.getByRole('status')).toHaveText(
              english.problems.fresh_authentication_required!,
            )
          }
          await page.keyboard.press('Escape')
        }
        await expect(dialog).toHaveCount(0)
        await expect(panel).not.toContainText(english.success)
      },
      { requests: 0 },
    )

  await expectAdded(
    async () => {
      await open('deleteRecentOld')
      await enter(inDialog('Send link'))
      await expect(dialog.getByRole('status')).toHaveText(english.problems.invalid!)
      await expect(again).toHaveCount(0)
      await page.keyboard.press('Escape')
    },
    { requests: 1, empty: 1 },
  )

  // Canceling keeps the session. Signing in again then needs a new request by hand.
  await expectAdded(
    async () => {
      await oldSignIn('deleteStale')
      await expect(dialog).toContainText(confirmationEnglish.signInAgainText)
      await page.keyboard.press('Tab')
      await expect(inDialog('Cancel')).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(again).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(again).toHaveCount(0)
      await expect(inDialog('Send link')).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(remove).toBeFocused()
    },
    { requests: 1, empty: 1 },
  )
  for (const mode of ['deleteStale', 'deleteStaleEnded', 'deleteStaleRetry', 'deleteStaleLegacy']) {
    const retry = mode === 'deleteStaleRetry'
    await demo.selectOption('full')
    await expectAdded(
      async () => {
        if (mode === 'deleteStaleLegacy') {
          await open(mode)
          await enter(inDialog('Send link'))
          await expect(dialog).toContainText(english.problems.fresh_authentication_required!)
          await expect(inDialog(english.login)).toBeFocused()
        } else await oldSignIn(mode)
        await page.keyboard.press('Enter')
        if (retry) {
          await expect(dialog.getByRole('status')).toHaveText(english.error)
          await expect(again).toBeFocused()
          await page.keyboard.press('Enter')
        }
        await expect(dialog).toHaveCount(0)
        await expect(panel.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
        await expect(page.getByText(english.success, { exact: true })).toHaveCount(0)
        await expect(page.getByText(english.accepted, { exact: true })).toHaveCount(0)
      },
      { requests: 1, empty: 1, logouts: retry ? 2 : 1 },
    )
    if (mode !== 'deleteStale') continue
    await panel.getByRole('button', { name: 'Use passkey' }).click()
    await expectAdded(
      async () => {
        await enter(remove)
        await enter(inDialog('Send link'))
        await expect(waiting).toBeFocused()
      },
      { requests: 1, empty: 1 },
    )
  }

  for (const mode of ['mobileStale', 'mobileStaleLate', 'mobileStaleRetry', 'mobileStaleError'])
    await expectAdded(
      async () => {
        await oldSignIn(mode)
        await page.keyboard.press('Enter')
        if (mode === 'mobileStaleRetry') {
          await expect(dialog.getByRole('status')).toHaveText(english.error)
          await expect(again).toBeFocused()
          await page.keyboard.press('Enter')
        }
        await expect(dialog).toHaveCount(0)
        await expect(panel.getByRole('button', { name: 'Profile', exact: true })).toHaveCount(0)
        await expect(panel).not.toContainText(english.success)
        await expect(panel).not.toContainText(english.accepted)
        if (mode === 'mobileStaleError') await expect(panel).toContainText(english.error)
        else await expect(panel).not.toContainText(english.error)
        await expect(page.locator('body')).not.toContainText('sample-private-value')
      },
      { requests: 1, empty: 1, erased: mode === 'mobileStaleError' ? 0 : 1 },
    )
  expect(Object.keys(confirmationGerman).sort()).toEqual(Object.keys(confirmationEnglish).sort())
}

// HTTP is only for a page and a provider that are both on a loopback host.
export const providerAddresses: [origin: string, address: string, accepted: boolean][] = [
  ['http://localhost', 'http://localhost:9000/authorize', true],
  ['http://localhost', 'http://127.0.0.1:9000/authorize', true],
  ['http://localhost', 'http://[::1]:9000/authorize', true],
  ['http://127.0.0.1', 'http://localhost:9000/authorize', true],
  ['http://[::1]', 'http://localhost:9000/authorize', true],
  ['https://app.invalid', 'https://provider.invalid/authorize', true],
  ['http://localhost', 'http://provider.invalid/authorize', false],
  ['http://localhost', 'http://localhost.provider.invalid/authorize', false],
  ['http://localhost', 'http://reader@localhost:9000/authorize', false],
  ['https://app.invalid', 'http://localhost:9000/authorize', false],
  ['https://app.invalid', 'http://provider.invalid/authorize', false],
]

export async function checkProviderAddress(
  page: Page,
  origin: string,
  address: string,
  accepted: boolean,
) {
  const home = origin + '/custom'
  let visits = 0
  await page.context().addCookies([{ url: origin, name: 'demo-server', value: 'yes' }])
  await page.route('**/authorize', (route) => {
    visits++
    return route.fulfill({ contentType: 'text/html', body: '<p>Provider</p>' })
  })
  await page.route('**/demo/auth/v1/**', (route) =>
    route.fulfill({
      json: { authorization_url: address, attempt_id: '01942ae0-65ad-7111-8111-123456789abc' },
    }),
  )
  await page.goto(home)
  await page.getByLabel('Account demo').selectOption('redirect')
  await page.getByRole('button', { name: 'Sign in with Example ID' }).click()
  const dialog = page.getByRole('region', { name: 'Account', exact: true })
  if (accepted) await expect(page).toHaveURL(address)
  else {
    await expect(dialog.getByRole('status')).toHaveText('Request failed. Try again.')
    await expect(page).toHaveURL(home)
  }
  expect(visits, `${origin} to ${address}`).toBe(accepted ? 1 : 0)
}
export async function checkMobile(page: Page) {
  await page.locator('#account-language').selectOption('en-US')
  const mode = page.getByLabel('Account demo')
  const panel = page.getByRole('region', { name: 'Account', exact: true })
  const button = (name: string) => panel.getByRole('button', { name, exact: true })
  const log = page.locator('details').filter({ hasText: 'Demo requests' })
  const dialog = page.getByRole('dialog')
  // A key press does not wait for the button, and a disabled one ignores it.
  const enter = async (target: Locator) => {
    await expect(target).toBeEnabled()
    await target.press('Enter')
  }
  const leaks: string[] = []
  const inspect = (message: { text: () => string }) => {
    if (message.text().includes('sample-private-value')) leaks.push('echo')
  }
  page.on('console', inspect)
  await mode.selectOption('mobileLogin')
  await enter(button('Sign in'))
  await expect(log).toContainText('Host sign-in')
  await expect(log).toContainText('Host refresh')
  await expect(log).toContainText('/pictures/')
  await expect(button('Sign out all other devices')).toHaveCount(0)
  await enter(button('Delete account'))
  await enter(dialog.getByRole('button', { name: 'Send link' }))
  await dialog.getByRole('button', { name: 'Confirm with passkey' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(panel.getByRole('status').filter({ hasText: 'We sent an email' })).toBeFocused()
  await expect(button('Withdraw request')).toBeEnabled()
  await enter(button('Withdraw request'))
  await expect(panel).toContainText(deletionEnglish.withdrawn)
  await enter(button('Profile'))
  await enter(page.getByRole('menuitem', { name: 'Sign out' }))
  await expect(log).toContainText('Revoke and erase')
  await expect(button('Profile')).toHaveCount(0)
  await mode.selectOption('mobileOffline')
  await enter(button('Profile'))
  await enter(page.getByRole('menuitem', { name: 'Sign out' }))
  await expect(log).toContainText('Offline erase')
  await mode.selectOption('mobileError')
  await enter(button('Delete account'))
  await enter(dialog.getByRole('button', { name: 'Send link' }))
  await dialog.getByRole('button', { name: 'Confirm with password' }).click()
  await dialog.getByLabel('Current password').fill('demo-password')
  await dialog.getByRole('button', { name: 'Confirm with password' }).click()
  await expect(dialog.getByRole('status')).toContainText(english.error)
  await expect(page.locator('body')).not.toContainText('sample-private-value')
  expect(leaks).toEqual([])
  page.off('console', inspect)
  await page.keyboard.press('Escape')
  await mode.selectOption('mobileNow')
  await expect(log).toContainText('GET invitations')
  await enter(button('Delete account'))
  await enter(dialog.getByRole('button', { name: 'Delete account' }))
  await dialog.getByRole('button', { name: 'Sign in with Example ID' }).click()
  await enter(dialog.getByRole('button', { name: 'Delete account' }))
  await expect(log.getByText('Host verification', { exact: true })).toHaveCount(2)
  await expect(log.getByText('Revoke and erase', { exact: true })).toHaveCount(2)
  await expect(button('Profile')).toHaveCount(0)
  await mode.selectOption('mobileCode')
  await enter(button('Change password'))
  const password = dialog.getByLabel('New password')
  const submit = dialog.getByRole('button', { name: 'Change password' })
  const provider = dialog.getByRole('button', { name: 'Sign in with Example ID' })
  await password.fill('replacement-password')
  await enter(submit)
  await provider.click()
  await expect(provider).toHaveCount(0)
  await password.fill('replacement-password')
  await dialog.getByRole('textbox', { name: 'Authenticator code' }).first().focus()
  await page.keyboard.type('000000')
  await enter(submit)
  await expect(dialog.getByRole('status')).toContainText(english.problems.unauthorized!)
  // The rejected proof is gone, so its expiry must not end a later attempt.
  await page.evaluate(() => {
    const now = Date.now
    Object.assign(window, { restoreNow: () => (Date.now = now) })
    Date.now = () => Date.parse('2032-01-01T00:00:00Z')
  })
  await password.fill('replacement-password')
  await enter(submit)
  await expect(provider).toBeVisible()
  await page.evaluate(() => (window as Window & { restoreNow?: () => void }).restoreNow?.())
  await provider.click()
  await expect(provider).toHaveCount(0)
  await password.fill('replacement-password')
  await dialog.getByRole('textbox', { name: 'Authenticator code' }).first().focus()
  await page.keyboard.type('123456')
  await enter(submit)
  await expect(log.getByText('Revoke and erase', { exact: true })).toHaveCount(3)
  await expect(button('Profile')).toHaveCount(0)
  for (const scenario of ['mobileProfileExpired', 'mobilePreviewExpired']) {
    const write = scenario === 'mobileProfileExpired'
    const route = write ? 'GET accounts/current/profile' : 'POST invitations/preview'
    const calls = log.getByText(route, { exact: true })
    const before = await calls.count()
    const sessions = log.getByText('GET sessions/current', { exact: true })
    const initial = await sessions.count()
    await mode.selectOption(scenario)
    if (write) {
      await enter(button('Delete account'))
      await enter(dialog.getByRole('button', { name: 'Send link' }))
      await dialog.getByRole('button', { name: 'Confirm with password' }).click()
      await dialog.getByLabel('Current password').fill('demo-password')
      await dialog.getByRole('button', { name: 'Confirm with password' }).click()
    }
    await expect(panel).toContainText(english.problems.unauthorized!)
    await expect(panel).not.toContainText(english.success)
    await expect(button('Profile')).toHaveCount(0)
    await expect(calls).toHaveCount(before + (write ? 3 : 1))
    await expect(sessions).toHaveCount(initial + (write ? 3 : 1))
  }
  for (const [scenario, route, limit] of [
    ['mobileRepeatedCursor', 'GET accounts/current/sign-in-methods', 2],
    ['mobileChangingCursor', 'GET invitations', 100],
  ] as const) {
    const calls = log.getByText(route, { exact: true })
    const before = await calls.count()
    await mode.selectOption(scenario)
    await expect(panel).toContainText(english.error)
    await expect(button(english.retry)).toBeEnabled()
    await expect(calls).toHaveCount(before + limit)
    await expect(page.locator('body')).not.toContainText('sample-private-value')
    await expect(panel).not.toContainText('friend@example.com')
    if (scenario === 'mobileRepeatedCursor') await expect(button('Profile')).toHaveCount(0)
  }
  await mode.selectOption('mobileSlow')
  await expect(log).toContainText('Refreshing')
  await mode.selectOption('full')
  await expect(log.getByText('Refresh canceled', { exact: true })).toHaveCount(1)
  await expect(button('Sign in')).toBeVisible()
  await mode.selectOption('mobileSlow')
  await expect(log).toContainText('Refreshing')
  await enter(page.getByRole('button', { name: 'Offline sign-out' }))
  await expect(log.getByText('Refresh canceled', { exact: true })).toHaveCount(2)
  await expect(button('Profile')).toHaveCount(0)
  await mode.selectOption('full')
  await expect(button('Sign in')).toBeVisible()
}

export async function checkMobilePrivacy(page: Page) {
  const picker = page.getByLabel('Mobile privacy')
  const paragraphs = page.locator('[data-mobile-privacy]')
  await expect(paragraphs).toHaveCount(0)
  await picker.press('ArrowDown')
  await expect(paragraphs).toHaveCount(2)
  await expect(paragraphs.first()).toContainText('Mit Face ID')
  await expect(paragraphs.last()).toContainText('verschlüsselte Kopie')
  await picker.press('ArrowDown')
  await expect(paragraphs).toHaveCount(4)
  await page.locator('main').getByRole('button', { name: 'Language', exact: true }).press('Enter')
  await page.getByRole('menuitemradio', { name: 'English' }).press('Enter')
  await expect(paragraphs.first()).toContainText('Apple distributes')
  await expect(paragraphs.nth(1)).toContainText('APNs')
  await picker.press('Home')
  await expect(paragraphs).toHaveCount(0)
}

async function observeStorage(page: Page) {
  const violations: string[] = []
  await page.exposeFunction('reportStoredProof', () => violations.push('secret in sessionStorage'))
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (
        this === sessionStorage &&
        (/"challenge"|"current_password"|"new_password"|demo-password|replacement-password|discard-this-password/.test(
          value,
        ) ||
          value.includes('a'.repeat(43)))
      )
        void (window as Window & { reportStoredProof?: () => void }).reportStoredProof?.()
      set.call(this, key, value)
    }
  })
  return violations
}

export async function checkIdentity(page: Page, origin: string) {
  const violations = await observeStorage(page)
  const pictures =
    process.env.UI_IDENTITY_SCREENSHOTS || '.playground/.output/identity-confirmation'
  const dialog = page.getByRole('dialog')
  const example = page.getByRole('region', { name: 'Identity confirmation' })
  const button = (name: string) => dialog.getByRole('button', { name, exact: true })
  const escape = () => page.keyboard.press('Escape')
  async function capture(kind: string) {
    await expect(dialog).toHaveCount(1)
    for (const width of [390, 1440, 2560]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme })
        await expect(page.locator('html')).toHaveCSS('color-scheme', colorScheme)
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({
          path: pictures + '/' + kind + '-' + width + '-' + colorScheme + '.png',
          animations: 'disabled',
        })
      }
    }
  }
  for (const [language, labels] of [
    ['de-DE', german],
    ['en-US', english],
  ] as const) {
    await page.goto(origin + '/custom', { waitUntil: 'networkidle' })
    await page.locator('#account-language').selectOption(language)
    await example.getByLabel('Example language').selectOption(language)
    const l = labels.confirmation!
    const panel = page.getByRole('region', { name: labels.account, exact: true })
    const mode = page.getByLabel('Account demo')
    const open = (name: string) => panel.getByRole('button', { name, exact: true }).click()
    const submit = (name: string) => button(name).click()
    async function password() {
      await submit(l.password)
      await dialog.getByLabel(labels.currentPassword).fill('demo-password')
      await submit(l.password)
    }
    async function start(name: string, detail = '') {
      await open(name + detail)
      await expect(dialog.getByRole('combobox')).toHaveCount(0)
      await submit(name)
    }
    if (language === 'de-DE') {
      await example.getByRole('button', { name: l.title }).click()
      await capture('dialog')
      await escape()
    }
    await example.getByLabel('Confirmation example').selectOption('sign in again')
    await example.getByRole('button', { name: l.title }).click()
    await expect(dialog).toContainText(l.signInAgainText!)
    await expect(dialog.getByRole('button')).toHaveText([l.signInAgain!, ''])
    await expect(dialog.getByRole('textbox')).toHaveCount(0)
    await escape()
    await example.getByLabel('Confirmation example').selectOption('recovery')
    await example.getByRole('button', { name: l.title }).click()
    await expect(dialog.getByLabel(labels.recovery, { exact: true })).toBeVisible()
    await escape()
    await mode.selectOption('deleteStale')
    await open(labels.deletion)
    await submit(language === 'de-DE' ? deletionGerman.request : deletionEnglish.request)
    await expect(button(l.signInAgain!)).toBeFocused()
    await capture('sign-in-again-' + language)
    await submit(l.signInAgain!)
    await expect(panel.getByRole('button', { name: labels.login, exact: true })).toBeVisible()
    await mode.selectOption('oldPasskey')
    await open(labels.change_password)
    const change = async () => {
      await dialog.getByLabel(labels.newPassword).fill('replacement-password')
      await submit(labels.change_password)
      await expect(button(l.passkey)).toBeFocused()
    }
    await change()
    if (language === 'de-DE') await capture('account')
    await escape()
    await expect(dialog.getByRole('status')).toHaveText(labels.canceled)
    await change()
    await submit(l.passkey)
    await expect(panel.getByRole('button', { name: labels.login, exact: true })).toBeVisible()
    await mode.selectOption('oldPassword')
    await start(labels.register_passkey)
    await expect(button(l.passkey)).toHaveCount(0)
    await password()
    await start(labels.remove_passkey, ' AQID')
    await submit(l.passkey)
    await open(labels.link_oidc + ' Example ID')
    await password()
    await start(labels.unlink_oidc, ' Example ID · reader@example.com · sample')
    await password()
    await start(labels.setup_totp)
    await password()
    // Typed earlier, the code is lost in the confirmation that is still open.
    await expect(
      dialog.getByRole('textbox', { name: labels.otp, exact: true }).first(),
    ).toBeFocused()
    await page.keyboard.type('123456')
    await submit(labels.confirmTotp)
    await expect(dialog).toContainText('abcde-23456')
    await escape()
    for (const action of [labels.regenerate_codes, labels.disable_totp]) {
      await start(action)
      await submit(l.password)
      await dialog.getByLabel(labels.currentPassword).fill('demo-password')
      await submit(labels.recovery)
      await dialog.getByLabel(labels.recovery, { exact: true }).fill('abcde-23456')
      await submit(l.password)
      if (action === labels.regenerate_codes) {
        await expect(dialog).toContainText('abcde-23456')
        await escape()
      }
    }
    await start(labels.deletion)
    await password()
    await expect(dialog).toHaveCount(0)
    await mode.selectOption('oldCode')
    await open(labels.create_api_key)
    await dialog.getByLabel(labels.name).fill('Reports')
    await dialog.getByLabel(labels.scope).fill('read')
    await submit(labels.create_api_key)
    await submit(l.passkey)
    await dialog.getByLabel(labels.otp, { exact: true }).fill('123456')
    await submit(labels.verify)
    await expect(dialog).toContainText('demo-once')
    await escape()
    await example.getByLabel(labels.name).fill('Reports')
    await example.getByLabel(labels.scope).fill('read')
    await example.getByRole('button', { name: labels.create_api_key }).click()
    await submit(l.provider.replace('{provider}', 'Example ID'))
    await page.getByRole('button', { name: /^(Approve|Zustimmen)$/ }).click()
    await expect(example.getByRole('status')).toHaveText('Reports · read · 1')
    await page.evaluate(() => sessionStorage.clear())
  }
  expect(violations).toEqual([])
}
