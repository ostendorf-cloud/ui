// SPDX-License-Identifier: Apache-2.0
import { checkAccounts, checkMailHistory } from './check_accounts.ts'

// Opens every page of the built playground in Chromium, without a Content-Security-Policy. It fails
// on a console error, a page error, a failed request, a response of 400 or more, and on a page
// without exactly one h1 inside main. The pages are the .vue files under .playground/app/pages.
//
// Usage: node scripts/check_pages.ts [directory]
import { readdirSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { chromium } from '@playwright/test'

const root = resolve(process.argv[2] ?? '.playground/.output/public')
const source = '.playground/app/pages'
const origin = 'http://localhost'

const files = readdirSync(source, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.vue'))
  .sort()
if (files.length === 0) {
  console.error(`check_pages: no page under ${source}`)
  process.exit(1)
}
const dynamic = files.filter((file) => file.includes('['))
if (dynamic.length > 0) {
  for (const file of dynamic) {
    console.error(
      `check_pages: ${join(source, file)}: a dynamic route, the check does not know its parameters`,
    )
  }
  process.exit(1)
}
const paths = files.map((file) => {
  const parts = file.slice(0, -'.vue'.length).split(sep)
  if (parts.at(-1) === 'index') parts.pop()
  return `/${parts.join('/')}`
})

const problems: string[] = []
const browser = await chromium.launch()
try {
  for (const path of paths) {
    const report = (problem: string) => problems.push(`${path}: ${problem}`)
    const page = await browser.newPage()
    // No server: every request is answered from the build directory.
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      const pathname = decodeURIComponent(url.pathname)
      // A path without a file extension gets the fallback of a single page app.
      if (extname(pathname) === '') return route.fulfill({ path: join(root, '200.html') })
      const file = join(root, pathname)
      if (!file.startsWith(root + sep)) return route.fulfill({ status: 403 })
      return route.fulfill({ path: file }).catch(() => route.fulfill({ status: 404 }))
    })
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
      if (path === '/custom') {
        await checkMailHistory(page)
        await checkAccounts(page)
      }
    } catch (error) {
      report(`the check failed: ${error instanceof Error ? error.message : String(error)}`)
    }
    await page.close()
  }
} finally {
  await browser.close()
}

if (problems.length > 0) {
  for (const problem of new Set(problems)) console.error(`check_pages: ${problem}`)
  process.exit(1)
}
console.log(`check_pages: ${paths.length} pages rendered without an error`)
