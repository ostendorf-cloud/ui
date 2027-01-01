// SPDX-License-Identifier: Apache-2.0
import { chromium, expect } from '@playwright/test'
import { checkLayoutFixtures } from '../tests/layout.ts'
import { checkLayout, checkLayoutCoverage } from './layout.mjs'
import { origin, paths, serve } from './playground.ts'
import { checkSettingsLayout } from './check_settings_layout.ts'

const urls = paths.map((path) => origin + path)
const start = performance.now()
const browser = await chromium.launch()
try {
  const layout = await browser.newPage()
  await serve(layout, origin)
  await checkLayoutFixtures(layout, origin)

  urls.push(
    origin + '/account?appearance=tiles',
    origin + '/settings?deletion=general&groups=10&tab=general',
    origin + '/settings?groups=10&tab=ai',
    origin + '/settings?layout=review&tab=general',
    origin + '/settings?layout=review&tab=ai&scope=household',
    origin + '/settings?groups=10&tab=workspace',
    origin + '/settings?groups=10&tab=data',
  )

  checkLayoutCoverage('.playground/app/pages', urls)
  await checkLayout(layout, urls, async (page, url, theme) => {
    await page.locator('main h1').waitFor()
    await expect(page.locator('html')).toHaveCSS('color-scheme', theme)
    if (url.includes('deletion=general'))
      await page.getByText('Passkey 1', { exact: true }).waitFor()
  })
  await checkSettingsLayout(layout, origin)
} finally {
  await browser.close()
}
const elapsed = Math.round(performance.now() - start)
console.log(`checkLayout: ${urls.length} pages and fixtures in ${elapsed}ms`)
if (elapsed > 120_000) throw new Error('Layout check exceeded two minutes')
