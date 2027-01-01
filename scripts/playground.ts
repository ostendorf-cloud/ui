// SPDX-License-Identifier: Apache-2.0
import { readdirSync } from 'node:fs'
import { extname, join, resolve, sep } from 'node:path'
import { expect, type Page } from '@playwright/test'

const root = resolve(process.argv[2] ?? '.playground/.output/public')
const source = '.playground/app/pages'
export const origin = 'http://localhost'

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
export const paths = files.map((file) => {
  const parts = file.slice(0, -'.vue'.length).split(sep)
  if (parts.at(-1) === 'index') parts.pop()
  return `/${parts.join('/')}`
})

// No server: every request is answered from the build directory.
export async function serve(page: Page, origin: string) {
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
}

export async function waitForScripts(page: Page, timeout?: number) {
  // Lazy imports and prefetches can outlast networkidle and be aborted by the next navigation.
  const mounted = Date.now()
  await expect
    .poll(
      async () => {
        const cutoff = Date.now() - 500
        if (mounted > cutoff) return false
        return (await page.requests()).every((request) => {
          if (request.failure()) return true
          if (
            request.resourceType() !== 'script' &&
            request.headers()['sec-purpose'] !== 'prefetch'
          )
            return true
          const { startTime, responseEnd } = request.timing()
          return responseEnd >= 0 && startTime + responseEnd <= cutoff
        })
      },
      { timeout },
    )
    .toBe(true)
}
