// SPDX-License-Identifier: Apache-2.0
import { checkAccountKeyboard } from './check_accounts.ts'
import { checkSelectKeyboard, checkSelectTouch } from './check_select.ts'

// Serves the built playground under the Content-Security-Policy of static-server 0.2.0 and drives the
// header controls, the chart page, the page /csp, and the dialog footer and selects on /custom in
// Chromium. It checks the chart series color and tooltip, the footer button order, and that a color
// mode is stored only after a choice, at once, and removed by System. It fails on a policy
// violation, a console error, a page error or a failed request. At the end it adds a style element
// on purpose and must see the violation, so the check cannot pass while it is blind.
//
// Before the browser starts, it compares the style elements with media "not all" in the served head
// with the texts that the installed reka-ui writes at run time.
//
// One violation is expected: the splitter appends an empty style element before it sets its text, and
// static-server 0.2.0 hashes no empty element. It is ignored while the check drives the splitter.
//
// Usage: node scripts/check_csp.ts [directory]
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium, expect, type Page } from '@playwright/test'
import { colorModeKey } from '../app/color-mode.ts'

const root = resolve(process.argv[2] ?? '.playground/.output/public')

// The directives of `Policy` with no options in internal/csp/csp.go of static-server v0.2.0. The
// hashes of the inline scripts and styles of the served document come after 'self'. There is no
// style-src-attr, so a style attribute written at run time is blocked.
function policy(scripts: string[], styles: string[]): string {
  return [
    "default-src 'self'",
    ['script-src', "'self'", ...scripts].join(' '),
    ['style-src', "'self'", ...styles].join(' '),
    "img-src 'self' data:",
    "connect-src 'self'",
    "font-src 'self'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}

function hashSource(body: string): string {
  return `'sha256-${createHash('sha256').update(body).digest('base64')}'`
}

// The hash of each non-empty inline script without a src and of each style element.
function inlineHashes(html: string): { scripts: string[]; styles: string[] } {
  const scripts = new Set<string>()
  const styles = new Set<string>()
  for (const match of html.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
    const [, tag, attributes, body] = match
    if (body.trim() === '') continue
    if (body.includes('\r')) throw new Error(`an inline ${tag} contains a carriage return`)
    if (tag.toLowerCase() === 'script') {
      if (/\ssrc\s*=\s*["']?[^\s"'>]/i.test(attributes)) continue
      scripts.add(hashSource(body))
    } else {
      styles.add(hashSource(body))
    }
  }
  return { scripts: [...scripts], styles: [...styles] }
}

const rekaDist = fileURLToPath(new URL('../node_modules/reka-ui/dist', import.meta.url))

// The texts of the style elements in the templates of reka-ui. The layer does not use the generic
// Viewport, and `vapor` is a second build of the same components.
async function viewportStyles(): Promise<string[]> {
  const texts: string[] = []
  for (const name of await readdir(rekaDist, { recursive: true })) {
    const file = name.split(sep).join('/')
    if (!file.endsWith('.js') || file.startsWith('vapor/') || file === 'Viewport/Viewport.js') {
      continue
    }
    const source = await readFile(join(rekaDist, file), 'utf8')
    const elements = source.match(/as: "style"/g)?.length ?? 0
    const found = [...source.matchAll(/as: "style"[\s\S]*?createTextVNode\(("(?:[^"\\]|\\.)*")/g)]
    if (found.length !== elements) {
      throw new Error(`reka-ui ${file}: ${elements} style elements, ${found.length} texts read`)
    }
    texts.push(...found.map((match) => JSON.parse(match[1]) as string))
  }
  return texts
}

// The texts that the splitter of reka-ui writes for the drag cursor, read by running its code with
// a document that only keeps the text.
async function splitterStyles(): Promise<string[]> {
  const element = { textContent: '' }
  const fake = {
    createElement: () => element,
    head: { appendChild: () => {}, removeChild: () => {} },
  }
  const url = pathToFileURL(join(rekaDist, 'utils/style.js')).href
  const splitter = (await import(url)) as {
    resetGlobalCursorStyle: () => void
    setGlobalCursorStyle: (state: string, flags: number) => void
  }
  const texts = new Set<string>()
  Object.assign(globalThis, { document: fake })
  try {
    for (const state of ['horizontal', 'vertical', 'intersection']) {
      for (let flags = 0; flags < 16; flags++) {
        splitter.resetGlobalCursorStyle()
        splitter.setGlobalCursorStyle(state, flags)
        texts.add(element.textContent)
      }
    }
  } finally {
    Reflect.deleteProperty(globalThis, 'document')
  }
  return [...texts]
}

// Compares both directions, so a copy that reka-ui no longer writes fails as well.
async function compareStyles(html: string): Promise<string[]> {
  const copies = new Set(
    [...html.matchAll(/<style\b[^>]*\smedia="not all"[^>]*>([\s\S]*?)<\/style>/gi)].map(
      (match) => match[1],
    ),
  )
  const written = new Set([...(await viewportStyles()), ...(await splitterStyles())])
  return [
    ...[...written]
      .filter((text) => !copies.has(text))
      .map((text) => `nuxt.config.ts lacks this style text of reka-ui: ${JSON.stringify(text)}`),
    ...[...copies]
      .filter((text) => !written.has(text))
      .map(
        (text) => `nuxt.config.ts has a style text reka-ui does not write: ${JSON.stringify(text)}`,
      ),
  ]
}

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

async function read(path: string): Promise<Buffer | undefined> {
  try {
    return await readFile(path)
  } catch {
    return undefined
  }
}

const server = createServer(async (request, response) => {
  const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
  const file = join(root, normalize(pathname.replace(/^\/app\//, '/')))
  let path = file
  if (file !== root && !file.startsWith(root + sep)) {
    response.writeHead(403).end()
    return
  }
  let body = await read(path)
  if (body === undefined && extname(pathname) === '') {
    path = join(file, 'index.html')
    body = await read(path)
  }
  if (body === undefined && extname(pathname) === '') {
    // The fallback of a single page app.
    path = join(root, '200.html')
    body = (await read(path)) ?? (await read(join(root, 'index.html')))
  }
  if (body === undefined) {
    response.writeHead(404).end()
    return
  }
  const headers: Record<string, string> = {
    'content-type': types[extname(path)] ?? 'application/octet-stream',
  }
  if (extname(path) === '.html') {
    if (pathname.startsWith('/app/')) {
      body = Buffer.from(body.toString('utf8').replace('baseURL:"/"', 'baseURL:"/app/"'))
    }
    const { scripts, styles } = inlineHashes(body.toString('utf8'))
    headers['content-security-policy'] = policy(scripts, styles)
  }
  response.writeHead(200, headers).end(body)
})
await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

const problems: string[] = []
const violations: string[] = []
let selfTest = false
// The hash of the empty text. Chromium names the hash of a blocked element in its console message.
const emptyHash = hashSource('')
let splitterSteps = false
let emptyReports = 0
problems.push(...(await compareStyles(await (await fetch(`${origin}/csp`)).text())))
const browser = await chromium.launch()
async function monitor(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.log(`CSP violation: ${event.violatedDirective} ${event.blockedURI}`)
    })
  })
  page.on('console', (message) => {
    const text = message.text()
    if (text.startsWith('CSP violation: ')) {
      violations.push(text.slice('CSP violation: '.length))
    } else if (
      splitterSteps &&
      message.type() === 'error' &&
      text.includes(`a hash (${emptyHash})`)
    ) {
      emptyReports++
    } else if (message.type() === 'error' && !selfTest) {
      problems.push(`console error: ${text}`)
    }
  })
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`))
  page.on('requestfailed', (request) => problems.push(`request failed: ${request.url()}`))
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.url()} answered ${response.status()}`)
  })
}
async function checkTypeface(override: boolean) {
  const page = await browser.newPage()
  await monitor(page)
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.resourceType() === 'font') requests.push(request.url())
  })

  if (override) {
    await page.route('**/*.css', async (route) => {
      const response = await route.fetch()
      const css = await response.text()
      await route.fulfill({ response, body: css + ':root{--ui-font-sans:system-ui}' })
    })
  } else {
    // Leave the SPA body empty so only the early font load can initiate a request.
    await page.route(origin + '/', async (route) => {
      const response = await route.fetch()
      const html = await response.text()
      await route.fulfill({
        response,
        body: html.replace(/<script type="module"[^>]*><\/script>/g, ''),
      })
    })
  }

  await page.goto(override ? origin + '/data' : origin + '/')
  if (override) {
    await expect(page.getByRole('heading', { name: 'Data display' })).toBeVisible()
    await expect(page.locator('body')).toHaveCSS('font-family', 'system-ui')
  }
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const latin = new RegExp(`^${origin}/[^ ]*inter-latin-wght-normal[^ ]*\\.woff2$`)
  expect(requests, 'font requests before Latin Extended text').toEqual(
    override ? [] : [expect.stringMatching(latin)],
  )

  if (!override) {
    await page.evaluate(async () => {
      const table = document.createElement('table')
      table.insertRow().insertCell().textContent = 'Łódź 123'
      document.body.append(table)
      table.getBoundingClientRect()
      await document.fonts.ready
    })
    await expect(page.getByRole('cell')).toHaveCSS('font-variant-numeric', 'tabular-nums')
    expect(requests, 'font requests with Latin Extended text').toEqual([
      expect.stringMatching(latin),
      expect.stringMatching(/inter-latin-ext-wght-normal.*\.woff2$/),
    ])
  }
  await page.close()
}

async function checkPictures(theme: 'dark' | 'light') {
  const opposite = theme === 'dark' ? 'light' : 'dark'
  const base = theme === 'dark' ? '/app' : ''
  const page = await browser.newPage({
    colorScheme: opposite,
    reducedMotion: theme === 'dark' ? 'reduce' : 'no-preference',
    viewport: { width: base ? 390 : 1280, height: 720 },
  })
  await monitor(page)
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
    colorModeKey,
    theme,
  ] as const)
  const requests: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.pathname.includes('footer-') || url.pathname.includes('rejected'))
      requests.push(url.pathname)
  })
  const delay = Promise.withResolvers<boolean>()
  await page.route('**/footer-*-preview.png', async (route) => {
    await delay.promise
    await route.continue()
  })
  await page.goto(origin + base + '/custom', { waitUntil: 'domcontentloaded' })
  const trigger = (kind: string) => page.getByRole('button', { name: `Enlarge ${kind} footer` })
  const site = trigger('site')
  const preview = site.locator('img')
  const path = (variant: string, size: string) => `${base}/footer-${variant}-${size}.png`
  await expect(preview).toHaveAttribute('src', path(theme, 'preview'))
  await page.evaluate(() => document.fonts.ready)
  const geometry = () =>
    site.evaluate((el) => [
      el.clientWidth,
      el.clientHeight,
      el.closest('[data-slot="card"]')!.clientHeight,
      el.closest('section')!.nextElementSibling!.getBoundingClientRect().top + scrollY,
    ])
  const before = await geometry()
  expect(before[1]).toBeGreaterThan(0)
  delay.resolve(true)
  await page.waitForLoadState('networkidle')
  expect(await geometry()).toEqual(before)
  const wanted = [path(theme, 'preview'), path('default', 'preview')]
  expect(requests.toSorted()).toEqual(wanted.toSorted())
  async function expand(kind: string, variant: string, key: string) {
    const button = trigger(kind)
    const alt = await button.locator('img').getAttribute('alt')
    expect(alt).toBeTruthy()
    if (key === 'click') await button.click()
    else {
      await button.focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('Shift+Tab')
      await expect(button).toBeFocused()
      await expect(button).not.toHaveCSS('box-shadow', 'none')
      await page.keyboard.press(key)
    }
    const dialog = page.getByRole('dialog', { name: `Enlarge ${kind} footer` })
    const close = dialog.getByRole('button', { name: `Close ${kind} footer` })
    const image = dialog.getByRole('img', { name: alt! })
    await expect(image).toHaveAttribute('src', path(variant, 'full'))
    await image.evaluate((el) => (el as HTMLImageElement).decode())
    wanted.push(path(variant, 'full'))
    expect(requests.toSorted()).toEqual(wanted.toSorted())
    await expect(image).toBeInViewport({ ratio: 1 })
    await expect(close).toBeInViewport({ ratio: 1 })
    const closeBox = (await close.boundingBox())!
    expect(closeBox.y + closeBox.height).toBeLessThan((await image.boundingBox())!.y)
    await expect(image).toHaveCSS('object-fit', 'contain')
    const overlay = page.locator('[data-slot="dialog-overlay"]')
    await expect(overlay).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.8)')
    for (const layer of [dialog, overlay]) {
      await expect(layer).toHaveCSS('animation-name', 'none')
      await expect(layer).toHaveCSS('transition-duration', '0s')
    }
    for (const tab of ['Tab', 'Shift+Tab']) {
      await page.keyboard.press(tab)
      await expect(close).toBeFocused()
    }
    if (key === 'click') await close.click()
    else await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(button).toBeFocused()
    expect(await geometry()).toEqual(before)
  }
  await expand('site', theme, 'Enter')
  await expand('tablet', 'default', 'click')
  await page.getByRole('banner').getByRole('button', { name: 'Theme', exact: true }).first().click()
  await page.getByRole('menuitemradio', { name: opposite, exact: false }).click()
  await expect(preview).toHaveAttribute('src', path(opposite, 'preview'))
  wanted.push(path(opposite, 'preview'))
  await preview.evaluate((el) => (el as HTMLImageElement).decode())
  expect(requests.toSorted()).toEqual(wanted.toSorted())
  await expand('site', opposite, 'Space')
  await page.context().close()
}

try {
  await checkTypeface(false)
  await checkTypeface(true)
  await checkPictures('dark')
  await checkPictures('light')
  for (const colorScheme of ['light', 'dark'] as const) {
    const keyboard = await browser.newPage({ colorScheme })
    await monitor(keyboard)
    await keyboard.goto(`${origin}/custom`)
    await checkSelectKeyboard(keyboard)
    await keyboard.close()
  }
  const touch = await browser.newPage({ viewport: { width: 390, height: 800 }, hasTouch: true })
  await monitor(touch)
  await touch.goto(`${origin}/custom`)
  await checkSelectTouch(touch)
  await touch.close()
  const page = await browser.newPage()
  await monitor(page)
  page.on('request', (request) => {
    if (request.url().includes('rejected.png')) problems.push('requested a rejected picture')
  })
  const theme = page.getByRole('button', { name: 'Theme', exact: true })
  const language = page.getByRole('button', { name: 'Language', exact: true })
  const german = page.locator('header button[aria-label="Language"] rect[fill="#000000"]')
  const icon = (name: string) => page.locator(`header .theme-icon-${name}`)
  const expectIcon = async (name: string, where: string) => {
    for (const other of ['light', 'dark', 'system']) {
      const visible = await icon(other).isVisible()
      if (visible !== (other === name)) {
        problems.push(`${where}: the ${other} icon is ${visible ? 'shown' : 'hidden'}`)
      }
    }
  }
  const expectPreference = async (value: string, where: string) => {
    const html = page.locator('html')
    const actual = await html.getAttribute('data-theme-preference')
    if (actual !== value) problems.push(`${where}: data-theme-preference is ${actual}`)
  }

  const response = await page.goto(origin + '/', { waitUntil: 'networkidle' })
  if (response?.status() !== 200) problems.push(`/ answered ${response?.status()}`)
  if (
    !(response?.headers()['content-security-policy'] ?? '').includes("script-src 'self' 'sha256-")
  ) {
    problems.push('the policy of / has no hash of an inline script')
  }

  // The language switch: choose Deutsch.
  await language.click()
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
  await language.click()
  const checked = await page
    .getByRole('menuitemradio', { name: 'Deutsch' })
    .getAttribute('aria-checked')
  if (checked !== 'true') problems.push('the radio item Deutsch is not checked')
  if ((await german.count()) !== 1)
    problems.push('the language switch does not show the German flag')
  await page.keyboard.press('Escape')

  // The theme switch: choose Dark.
  await theme.click()
  await page.getByRole('menuitemradio', { name: 'Dark' }).click()
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'))
  await expectPreference('dark', 'after Dark')
  await expectIcon('dark', 'after Dark')

  // A reload shows the stored icon right after domcontentloaded.
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expectPreference('dark', 'after the reload')
  await expectIcon('dark', 'after the reload')
  await page.waitForLoadState('networkidle')
  if (!(await page.locator('html').evaluate((html) => html.classList.contains('dark')))) {
    problems.push('after the reload: the html element has no class dark')
  }

  // System shows the monitor icon, not the resolved light or dark.
  await theme.click()
  await page.getByRole('menuitemradio', { name: 'System' }).click()
  await expectPreference('system', 'after System')
  await expectIcon('system', 'after System')

  // Something other than the switch sets the preference, as a settings page does: the icon follows.
  const setPreference = (preference: 'light' | 'dark') =>
    page.evaluate((value) => {
      type Nuxt = { payload: { state: Record<string, { preference: string }> } }
      const root = document.querySelector('#__nuxt') as unknown as {
        __vue_app__: { config: { globalProperties: { $nuxt: Nuxt } } }
      }
      root.__vue_app__.config.globalProperties.$nuxt.payload.state['$scolor-mode'].preference =
        value
    }, preference)
  await setPreference('light')
  await page.waitForFunction(() => document.documentElement.dataset.themePreference === 'light')
  await expectIcon('light', 'after the preference was set from outside')

  // The switch must also pick up changes made while it was absent.
  await page.getByRole('banner').getByRole('link', { name: 'Content policy', exact: true }).click()
  await expect(theme).toHaveCount(0)
  const originalDocument = await page.evaluateHandle(() => document)
  await setPreference('dark')
  await page.waitForFunction((key) => localStorage.getItem(key) === 'dark', colorModeKey)
  await page.getByRole('link', { name: 'UI library', exact: true }).click()
  await expect(theme).toBeVisible()
  expect(await originalDocument.evaluate((original) => original === document)).toBe(true)
  await originalDocument.dispose()
  await expectPreference('dark', 'after returning home')
  await expectIcon('dark', 'after returning home')

  // A choice is stored at once. On this page the idle callbacks wait until the check runs them, as in
  // a browser that has no idle time before the reload.
  const early = await browser.newPage()
  early.on('pageerror', (error) => problems.push(`page error: ${error.message}`))
  await early.addInitScript(() => {
    const callbacks: IdleRequestCallback[] = []
    window.requestIdleCallback = (callback) => callbacks.push(callback)
    Object.assign(window, {
      runIdleCallbacks: () => {
        for (const callback of callbacks.splice(0)) {
          callback({ didTimeout: false, timeRemaining: () => 50 })
        }
      },
    })
  })
  const runIdleCallbacks = () =>
    early.evaluate(() => (window as unknown as { runIdleCallbacks: () => void }).runIdleCallbacks())
  const chooseEarly = async (name: string) => {
    await early.getByRole('button', { name: 'Theme', exact: true }).click()
    await early.getByRole('menuitemradio', { name }).click()
  }
  const expectStored = async (value: string | null, where: string) => {
    const actual = await early.evaluate((key) => localStorage.getItem(key), colorModeKey)
    if (actual !== value)
      problems.push(`${where}: the stored color mode is ${actual}, not ${value}`)
  }
  const expectClass = async (dark: boolean, where: string) => {
    const actual = await early.locator('html').evaluate((html) => html.classList.contains('dark'))
    if (actual !== dark) problems.push(`${where}: the page is ${actual ? 'dark' : 'light'}`)
  }

  const forceMode = () =>
    early.evaluate(() => {
      type Nuxt = { payload: { state: Record<string, { forced: boolean }> } }
      const root = document.querySelector('#__nuxt') as unknown as {
        __vue_app__: { config: { globalProperties: { $nuxt: Nuxt } } }
      }
      root.__vue_app__.config.globalProperties.$nuxt.payload.state['$scolor-mode'].forced = true
    })

  // The first visit with a dark system: the page is dark before a script of the app runs, and
  // nothing is stored, also not by the idle callbacks.
  let releaseScripts = () => {}
  const released = new Promise<void>((done) => (releaseScripts = done))
  await early.route('**/*.js', async (route) => {
    await released
    await route.continue()
  })
  await early.emulateMedia({ colorScheme: 'dark' })
  await early.goto(origin + '/', { waitUntil: 'commit' })
  await early.locator('#__nuxt').waitFor({ state: 'attached' })
  await expectClass(true, 'before the scripts of the first visit')
  releaseScripts()
  await early.waitForLoadState('networkidle')
  await early.unroute('**/*.js')
  await runIdleCallbacks()
  await expectStored(null, 'after the first visit')
  await expectClass(true, 'after the first visit')
  await early.emulateMedia({ colorScheme: 'light' })
  await early.reload({ waitUntil: 'networkidle' })
  await expectStored(null, 'before a choice')
  await chooseEarly('Dark')
  await expectStored('dark', 'right after Dark')
  await early.reload({ waitUntil: 'networkidle' })
  await expectStored('dark', 'after an early reload')
  await expectClass(true, 'after an early reload')

  // A page that forces its mode keeps it, and a choice made there is stored as well. The module does
  // not see that choice, so its idle callback must not put the old one back.
  await forceMode()
  await expectStored('dark', 'on a page with a forced mode')
  await chooseEarly('Light')
  await expectStored('light', 'right after Light on a page with a forced mode')
  await expectClass(true, 'after Light on a page with a forced mode')
  await runIdleCallbacks()
  await expectStored('light', 'after the idle callbacks on a page with a forced mode')

  // Going back to System removes the entry: on a page with a forced mode, before the idle callbacks
  // and after them. The page then follows the system again.
  await chooseEarly('System')
  await expectStored(null, 'after System on a page with a forced mode')
  await early.reload({ waitUntil: 'networkidle' })
  await chooseEarly('Dark')
  await chooseEarly('System')
  await expectStored(null, 'after an early System')
  await runIdleCallbacks()
  await expectStored(null, 'after an early System and the idle callbacks')
  await chooseEarly('Dark')
  await expectStored('dark', 'after a late Dark')
  await chooseEarly('System')
  await expectStored(null, 'after a late System')
  await early.emulateMedia({ colorScheme: 'dark' })
  await early.reload({ waitUntil: 'networkidle' })
  await expectStored(null, 'after System and a reload')
  await expectClass(true, 'after System and a reload')
  await early.close()

  // The chart page, opened through its link: the line and the tooltip have the series color.
  await page.getByRole('link', { name: 'Charts', exact: true }).click()
  const chart = page.locator('[data-slot="chart"]')
  const line = chart.locator('path[stroke="var(--color-value)"]').first()
  await line.waitFor()
  // The computed value of --chart-1, as the browser writes it for a color property.
  const series = await page.evaluate(() => {
    const probe = document.createElement('div')
    probe.style.color = 'var(--chart-1)'
    document.body.append(probe)
    const { color } = getComputedStyle(probe)
    probe.remove()
    return color
  })
  const stroke = await line.evaluate((path) => getComputedStyle(path).stroke)
  if (stroke !== series) problems.push(`the stroke of the line is ${stroke}, not ${series}`)
  if ((await page.locator('style[data-unovis]').count()) !== 0) {
    problems.push('unovis added a style element')
  }

  const box = await chart.boundingBox()
  if (!box) throw new Error('the chart has no box')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  // The tooltip of the middle point: its label is the x value 2, its value 6.
  const tooltip = chart.locator('div.shadow-xl')
  await tooltip.waitFor({ state: 'visible' })
  const text = (await tooltip.innerText()).split(/\s+/).join(' ').trim()
  if (text !== '2 Value 6') problems.push(`the tooltip says "${text}", not "2 Value 6"`)
  const indicator = await tooltip
    .locator('div[style*="--color-bg"]')
    .evaluate((element) => getComputedStyle(element).backgroundColor)
  if (indicator !== series) {
    problems.push(`the indicator of the tooltip is ${indicator}, not ${series}`)
  }

  // The components for which reka-ui adds a style element at run time.
  await page.goto(`${origin}/csp`, { waitUntil: 'networkidle' })
  await expect(page.locator('[data-rejected] button:disabled')).toHaveCount(6)
  await expect(page.locator('[data-rejected] img')).toHaveCount(0)
  const expectSheet = async (component: string) => {
    const style = page.locator(`[data-reka-${component}-viewport] + style`)
    if (!(await style.evaluate((element: HTMLStyleElement) => element.sheet !== null))) {
      problems.push(`the style element of the ${component} viewport has no stylesheet`)
    }
  }
  await expectSheet('scroll-area')

  const expectCursor = async (value: string, where: string) => {
    try {
      await page.waitForFunction(
        (cursor) => getComputedStyle(document.body).cursor === cursor,
        value,
        { timeout: 2000 },
      )
    } catch {
      const actual = await page.evaluate(() => getComputedStyle(document.body).cursor)
      problems.push(`${where}: the cursor is ${actual}, not ${value}`)
    }
  }
  const handle = await page.locator('[data-slot="resizable-handle"]').boundingBox()
  const group = await page.locator('[data-slot="resizable-panel-group"]').boundingBox()
  if (!handle || !group) throw new Error('/csp shows no resizable panels')
  const x = handle.x + handle.width / 2
  const y = handle.y + handle.height / 2
  const violationsBefore = violations.length
  splitterSteps = true
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 10, y, { steps: 5 })
  await expectCursor('ew-resize', 'during the drag')
  // The move that reaches a limit still resizes. The next move past it shows the limit cursor.
  await page.mouse.move(group.x + group.width - 5, y, { steps: 5 })
  await page.mouse.move(group.x + group.width - 2, y)
  await expectCursor('w-resize', 'past the right limit')
  await page.mouse.move(group.x + 5, y, { steps: 5 })
  await page.mouse.move(group.x + 2, y)
  await expectCursor('e-resize', 'past the left limit')
  await page.mouse.up()
  await page.mouse.move(group.x + group.width + 100, y, { steps: 5 })
  await expectCursor('auto', 'after the release')
  await page.waitForTimeout(500)
  splitterSteps = false
  // Each ignored console message has one violation event. Drop as many events as messages.
  for (let index = violations.length - 1; index >= violationsBefore && emptyReports > 0; index--) {
    if (violations[index] !== 'style-src-elem inline') continue
    violations.splice(index, 1)
    emptyReports--
  }
  if (emptyReports > 0) problems.push(`${emptyReports} console messages have no violation event`)

  await page.getByRole('combobox', { name: 'Framework', exact: true }).click()
  await page.getByRole('option', { name: 'Astro' }).waitFor()
  await expectSheet('select')
  await page.keyboard.press('Escape')
  await page.getByRole('option', { name: 'Astro' }).waitFor({ state: 'detached' })

  await page.getByText('Show all').click()
  await page.getByRole('option', { name: 'Astro' }).waitFor()
  await expectSheet('combobox')
  await page.keyboard.press('Escape')

  await page.goto(`${origin}/custom`, { waitUntil: 'networkidle' })
  await page.locator('#user-demo button').first().click()
  await page.getByRole('menuitem', { name: 'Extra' }).waitFor()
  await page.keyboard.press('Escape')
  const example = (name: string) =>
    page.locator('header').filter({ has: page.getByRole('link', { name, exact: true }) })
  for (const name of ['Example', 'URL only', 'Label only']) {
    const header = example(name)
    if (
      (await header.count()) !== 1 ||
      (await header.getByRole('link').count()) !== (name === 'Example' ? 2 : 4)
    ) {
      problems.push(`${name}: expected the header without Docs`)
    }
  }

  const brand = 'Example Project Management Suite'
  const header = example(brand)
  const link = (name: string) => header.getByRole('link', { name, exact: true })
  const docs = link('Documentation')
  const actions = [
    link(brand),
    docs,
    link('Legal'),
    header.getByRole('button', { name: 'Language' }),
    header.getByRole('button', { name: 'Theme' }),
    link('Repository'),
    link('App'),
  ]
  if (
    (await docs.getAttribute('href')) !== 'https://example.com/docs' ||
    (await docs.getAttribute('title')) !== 'Documentation'
  ) {
    problems.push('the Docs link needs its destination and tooltip')
  }
  const initialSize = page.viewportSize()
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    await link(brand).focus()
    await page.keyboard.press('Tab')
    if (
      !(await docs.evaluate(
        (el) => el.matches(':focus-visible') && getComputedStyle(el).boxShadow !== 'none',
      ))
    ) {
      problems.push(`header at ${width}px: Tab from home did not show focus on Docs`)
    }
    const row = await header.evaluate((el) =>
      el.firstElementChild!.getBoundingClientRect().toJSON(),
    )
    let end = row.left
    for (const action of actions) {
      const box = await action.boundingBox()
      if (
        !box ||
        box.x < end ||
        Math.abs(box.y + box.height / 2 - (row.top + row.height / 2)) > 1
      ) {
        problems.push(`header at ${width}px: missing, overlapping or wrapped ${action}`)
        break
      }
      end = box.x + box.width
    }
    if (
      end > row.right ||
      row.right - end > 24 ||
      (await header.evaluate((el) => el.scrollWidth > el.clientWidth))
    ) {
      problems.push(`header at ${width}px: overflow or misplaced controls`)
    }
    if (!(await docs.locator('svg[aria-hidden="true"]').isVisible())) {
      problems.push(`header at ${width}px: missing decorative Docs icon`)
    }
    if ((await docs.getByText('Documentation').isVisible()) !== (width === 1280)) {
      problems.push(`header at ${width}px: unexpected Docs label visibility`)
    }
  }
  if (initialSize) await page.setViewportSize(initialSize)

  // The dialog footer: the close button is left of the action on a wide screen, below it on a phone.
  await page.getByRole('button', { name: 'Dialog', exact: true }).click()
  const footer = page.locator('[data-slot="dialog-footer"]')
  const cancelButton = footer.getByRole('button', { name: 'Cancel', exact: true })
  const saveButton = footer.getByRole('button', { name: 'Save', exact: true })
  await saveButton.waitFor()
  const viewport = page.viewportSize()
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 })
    const cancel = await cancelButton.boundingBox()
    const save = await saveButton.boundingBox()
    if (!cancel || !save) throw new Error('the dialog footer lacks a button')
    const ordered =
      width === 1280 ? cancel.x + cancel.width <= save.x : cancel.y >= save.y + save.height
    if (!ordered) {
      const place = width === 1280 ? 'left of' : 'below'
      problems.push(`the dialog footer at ${width} px: Cancel is not ${place} Save`)
    }
  }
  if (viewport) await page.setViewportSize(viewport)
  await page.keyboard.press('Escape')
  await footer.waitFor({ state: 'detached' })
  const account = page.getByRole('region', { name: 'Account', exact: true })
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await account.getByLabel('Email', { exact: true }).focus()
    for (const name of [
      'Request password reset',
      'Password',
      'Sign in',
      'Use passkey',
      'Sign in with Example ID',
      'Create account',
    ]) {
      await page.keyboard.press('Tab')
      await expect(
        name === 'Password'
          ? account.getByLabel(name, { exact: true })
          : account.getByRole('button', { name, exact: true }),
      ).toBeFocused()
    }
    await account.getByLabel('Password', { exact: true }).press('Enter')
    await expect(account.getByRole('status')).toHaveText('Check the required fields.')
    await expect(account.getByLabel('Email', { exact: true })).toBeFocused()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await checkAccountKeyboard(page)
  const demo = page.getByLabel('Account demo')
  const retry = page.getByRole('button', { name: 'Try again', exact: true })
  for (const mode of ['inviteRetry', 'manageRetry']) {
    await demo.selectOption(mode)
    await retry.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('Request failed. Try again.', { exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(retry).toBeFocused()
    await page.keyboard.press('Enter')
    const result =
      mode === 'inviteRetry'
        ? page.getByText('You have an invitation.', { exact: true })
        : page.getByRole('heading', { name: 'Open invitations' })
    await expect(result).toBeFocused()
  }
  await demo.selectOption('inviteProof')
  await page.getByRole('button', { name: 'Send a confirmation code' }).focus()
  await page.keyboard.press('Enter')
  const code = page.getByLabel('Confirmation code', { exact: true })
  await expect(code).toBeFocused()
  await page.keyboard.type('c'.repeat(43))
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Check code' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('You have an invitation.', { exact: true })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Accept invitation' })).toBeFocused()
  await demo.selectOption('inviteSigned')
  const accept = page.getByRole('button', { name: 'Accept invitation' })
  await accept.focus()
  await expect(accept).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('You accepted the invitation.')).toBeFocused()
  await demo.selectOption('mailLogin')
  await page.getByRole('button', { name: 'Sign in with this link' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Profile', exact: true })).toBeVisible()
  await expect(page.getByText('Request succeeded.', { exact: true })).toHaveCount(0)
  await demo.selectOption('manage')
  const manager = page.getByRole('region', { name: 'Open invitations' })
  await manager.getByLabel('Expires').fill('2035-01-02T10:00')
  await manager.getByRole('button', { name: 'Create link' }).focus()
  await page.keyboard.press('Enter')
  await expect(manager.getByLabel('Invitation link')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(manager.getByRole('button', { name: 'Copy link' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(manager.getByRole('button', { name: /^Revoke invitation/ })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(manager.getByRole('status')).toHaveText('This invitation was revoked.')
  await expect(manager.getByRole('status')).toBeFocused()
  await demo.selectOption('mailOnly')
  const request = page.getByRole('button', { name: 'Email me a sign-in link' })
  await request.focus()
  await page.keyboard.press('Enter')
  await expect(
    page
      .getByRole('form', { name: 'Email me a sign-in link' })
      .getByLabel('Email', { exact: true }),
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(request).toBeFocused()

  // Self-test: a style element added at run time must be blocked.
  const before = violations.length
  selfTest = true
  await page.evaluate(() => {
    const style = document.createElement('style')
    style.textContent = 'body { outline: 1px solid red }'
    document.head.append(style)
  })
  await page.waitForTimeout(500)
  selfTest = false
  const added = violations.splice(before)
  if (added.length !== 1 || !added[0].startsWith('style-src')) {
    problems.push(
      `self-test: expected exactly one violation of style-src, got ${JSON.stringify(added)}`,
    )
  }
  for (const violation of violations) problems.push(`CSP violation: ${violation}`)
} catch (error) {
  problems.push(`the check failed: ${error instanceof Error ? error.message : String(error)}`)
} finally {
  await browser.close()
  server.close()
}

if (problems.length > 0) {
  for (const problem of new Set(problems)) console.error(`check_csp: ${problem}`)
  process.exit(1)
}
console.log(
  'check_csp: the style texts match reka-ui, no violation but the empty splitter element, no error and no failed request, the chart and its tooltip have the series color, the dialog footer has Cancel before the action, a color mode is stored only after a choice and at once, and the self-test saw its style violation',
)
