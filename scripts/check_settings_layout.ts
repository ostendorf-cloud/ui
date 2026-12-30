// SPDX-License-Identifier: Apache-2.0
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page } from '@playwright/test'

const pictures = process.env.UI_SETTINGS_SCREENSHOTS ?? '.playground/.output/settings'
const widths = [1280, 390, 1920, 2560]
const views = [
  { tab: 'general', cards: ['account', 'appearance', 'delete', 'notes', 'notifications'] },
  { tab: 'ai', cards: ['models'] },
]
const closeTo = (actual: number, expected: number, label: string) =>
  expect(Math.abs(actual - expected), label).toBeLessThanOrEqual(1)

export async function checkSettingsLayout(page: Page, origin: string) {
  mkdirSync(pictures, { recursive: true })
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    const baseline = new Map<number, { left: number; right: number }>()
    for (const { tab, cards } of views) {
      await page.goto(origin + '/settings?deletion=general&groups=10&tab=' + tab, {
        waitUntil: 'networkidle',
      })
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 })
        const name = `${tab} at ${width}px in ${theme}`
        await expect(page.locator('html')).toHaveCSS('color-scheme', theme)
        for (const id of cards) {
          const layout = await page.locator('#' + id).evaluate((wrapper) => {
            const frame = wrapper.getBoundingClientRect()
            const content = wrapper.firstElementChild!.getBoundingClientRect()
            const icon = wrapper.querySelector(':scope > a')!.getBoundingClientRect()
            const outside = Array.from(
              wrapper.querySelectorAll('button, a, input, select, textarea'),
            )
              .filter((element) => {
                if (!element.getClientRects().length) return false
                const box = element.getBoundingClientRect()
                return (
                  box.left < content.left - 1 ||
                  box.right > content.right + 1 ||
                  box.top < content.top - 1 ||
                  box.bottom > content.bottom + 1
                )
              })
              .map((element) => element.textContent || element.getAttribute('aria-label'))
            const walker = document.createTreeWalker(wrapper, NodeFilter.SHOW_TEXT)
            const range = document.createRange()
            while (walker.nextNode()) {
              const node = walker.currentNode
              if (
                !node.textContent?.trim() ||
                node.parentElement?.closest('select, [aria-hidden=true]')
              )
                continue
              range.selectNodeContents(node)
              if (
                Array.from(range.getClientRects()).some(
                  (box) =>
                    box.width > 1 &&
                    (box.left < content.left - 1 ||
                      box.right > content.right + 1 ||
                      box.top < content.top - 1 ||
                      box.bottom > content.bottom + 1),
                )
              )
                outside.push(node.textContent)
            }
            return {
              frame: { left: frame.left, right: frame.right },
              content: { left: content.left, right: content.right },
              icon: { top: icon.top - frame.top, right: frame.right - icon.right },
              outside,
            }
          })
          const edges = baseline.get(width) ?? layout.frame
          baseline.set(width, edges)
          const label = `${id} in ${name}`
          closeTo(layout.content.left, edges.left, `left edge of ${label}`)
          closeTo(layout.content.right, edges.right, `right edge of ${label}`)
          closeTo(layout.icon.top, 8, `link top inset of ${label}`)
          closeTo(layout.icon.right, 8, `link right inset of ${label}`)
          expect(layout.outside, `content outside ${label}`).toEqual([])
        }
        if (tab === 'general') {
          const account = page.locator('#account')
          await expect(account.getByRole('heading', { name: 'Account', exact: true })).toBeVisible()
          await expect(account.getByText('Passkey 1', { exact: true })).toBeVisible()
          await expect(account.getByText('Added Jan 1, 2031')).toBeVisible()
          await expect(
            account.getByRole('button', { name: /^Unlink provider · Example ID/ }),
          ).toBeVisible()
          await expect(
            page.locator('#delete').getByRole('heading', { name: 'Delete account' }),
          ).toBeVisible()
        } else {
          await expect(page.getByRole('switch', { name: 'Selected model' })).toBeChecked()
          const groups = await page
            .locator('[data-layout-frame="disclosure"]')
            .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().left))
          expect(groups).toHaveLength(3)
          expect(new Set(groups).size).toBe(width === 390 ? 1 : 2)
          if (width === 390) {
            const test = page.getByRole('button', { name: 'Test selected model' })
            await expect(test).toHaveCSS('font-size', '12px')
            const button = (await test.boundingBox())!
            const usage = (await page.getByText(/^Tokens today/).boundingBox())!
            expect(button.x).toBeGreaterThanOrEqual(usage.x + usage.width)
            closeTo(button.y + button.height / 2, usage.y + usage.height / 2, name)
          }
        }
        expect(
          await page.locator('html').evaluate((el) => el.scrollWidth),
          name,
        ).toBeLessThanOrEqual(width)
        await page.screenshot({
          path: join(pictures, `settings-${tab}-${width}-${theme}.png`),
          fullPage: true,
        })
      }
    }
  }
  await page.emulateMedia({ colorScheme: null })
}
