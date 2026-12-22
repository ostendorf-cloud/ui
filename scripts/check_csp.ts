// SPDX-License-Identifier: Apache-2.0

// Serves the built playground under the Content-Security-Policy of static-server 0.2.0 and drives the
// header controls and the chart page in Chromium. It checks the series color and the tooltip. It fails
// on a policy violation, a console error, a page error or a failed request. At the end it adds a style
// element on purpose and must see the violation, so the check cannot pass while it is blind.
//
// Usage: node scripts/check_csp.ts [directory]
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { chromium } from '@playwright/test'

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
  const file = join(root, normalize(pathname))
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
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.log(`CSP violation: ${event.violatedDirective} ${event.blockedURI}`)
    })
  })
  page.on('console', (message) => {
    const text = message.text()
    if (text.startsWith('CSP violation: ')) {
      violations.push(text.slice('CSP violation: '.length))
    } else if (message.type() === 'error' && !selfTest) {
      problems.push(`console error: ${text}`)
    }
  })
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`))
  page.on('requestfailed', (request) => problems.push(`request failed: ${request.url()}`))
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.url()} answered ${response.status()}`)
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
  await page.evaluate(() => {
    type Nuxt = { payload: { state: Record<string, { preference: string }> } }
    const root = document.querySelector('#__nuxt') as unknown as {
      __vue_app__: { config: { globalProperties: { $nuxt: Nuxt } } }
    }
    root.__vue_app__.config.globalProperties.$nuxt.payload.state['$scolor-mode'].preference =
      'light'
  })
  await page.waitForFunction(() => document.documentElement.dataset.themePreference === 'light')
  await expectIcon('light', 'after the preference was set from outside')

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
  'check_csp: no violation, no error and no failed request, the chart and its tooltip have the series color, and the self-test saw its style violation',
)
