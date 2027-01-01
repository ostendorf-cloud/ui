// SPDX-License-Identifier: Apache-2.0
import { setTimeout } from 'node:timers/promises'
import { expect, type Page } from '@playwright/test'
import { checkUserMenu } from '../scripts/check_user_menu.ts'
import { origin, waitForScripts } from '../scripts/playground.ts'

export async function checkScriptPrefetch(page: Page) {
  const asset = origin + '/prefetched.js'
  await page.route(origin, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<link rel="prefetch" as="script" href="/prefetched.js">',
    }),
  )
  let finished = false
  page.on('requestfinished', (request) => {
    if (request.url() === asset) finished = true
  })
  await page.route(asset, async (route) => {
    await setTimeout(2500)
    await route.fulfill({ contentType: 'text/javascript', body: '' })
  })
  const requested = page.waitForRequest(asset)
  await page.goto(origin)
  const request = await requested
  expect(request.resourceType()).toBe('other')
  expect(request.headers()['sec-purpose']).toBe('prefetch')
  await waitForScripts(page)
  expect(finished, 'waitForScripts returned while the prefetch was pending').toBe(true)
}

export async function checkUserMenuWithPendingPrefetch(page: Page) {
  const asset = origin + '/user-menu-prefetch.js'
  await page.route(asset, async (route) => {
    await setTimeout(12_000)
    await route.fulfill({ contentType: 'text/javascript', body: '' })
  })
  const requested = page.waitForRequest(asset)
  await page.evaluate((href) => {
    const link = document.createElement('link')
    link.rel = 'prefetch'
    link.as = 'script'
    link.href = href
    document.head.append(link)
  }, asset)
  const request = await requested
  await checkUserMenu(page)
  expect(request.failure(), 'the theme reload canceled the script prefetch').toBeNull()
  expect(request.timing().responseEnd).toBeGreaterThanOrEqual(0)
}
