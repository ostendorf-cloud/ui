// SPDX-License-Identifier: Apache-2.0
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Locator, type Page } from '@playwright/test'

const pictures = process.env.UI_PAGE_FRAME_SCREENSHOTS ?? '.playground/.output/page-frames'

async function bounds(locator: Locator) {
  await expect(locator).toBeVisible()
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected visible content with a bounding box')
  return box
}

function right(box: { x: number; width: number }) {
  return box.x + box.width
}

function expectCentered(
  frame: { x: number; width: number },
  room: { x: number; width: number },
  limit: number,
) {
  expect(Math.abs(frame.width - Math.min(room.width, limit))).toBeLessThan(2)
  expect(Math.abs(frame.x - room.x - (room.width - frame.width) / 2)).toBeLessThan(2)
}

async function checkThemeAndOverflow(page: Page, theme: 'light' | 'dark', width: number) {
  const root = page.locator('html')
  await expect(root).toHaveCSS('color-scheme', theme)
  const { scrollWidth, actual, themed } = await root.evaluate((el) => {
    const probe = document.createElement('span')
    probe.hidden = true
    probe.style.scrollbarColor = 'var(--muted-foreground) var(--background)'
    document.body.append(probe)
    const themed = getComputedStyle(probe).scrollbarColor
    probe.remove()
    return { scrollWidth: el.scrollWidth, actual: getComputedStyle(el).scrollbarColor, themed }
  })
  expect(scrollWidth).toBeLessThanOrEqual(width)
  expect(actual).not.toBe('auto')
  expect(actual).toBe(themed)
}

export async function checkCustomPageFrames(page: Page) {
  for (const name of [
    'Billing overview',
    'Invoice',
    'Notes',
    'Invoice draft',
    'Workspace settings',
    'Personal settings',
  ]) {
    await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: 'Summary', level: 3 })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Draft reference' })).toBeVisible()
  const navigation = page.getByRole('navigation', { name: 'Workspace settings' })
  await expect(navigation.getByRole('link', { name: 'Preferences' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Workspace name' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Preferred name' })).toBeVisible()
}

export async function checkPageFrames(page: Page, origin: string) {
  mkdirSync(pictures, { recursive: true })
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    const widths = [390, 1280, 1920, 2560, 3440]
    await page.goto(origin + '/page-frames', { waitUntil: 'networkidle' })
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      expect((await bounds(page.getByRole('main'))).width).toBeGreaterThan(width * 0.95)
      const room = await bounds(page.locator('[data-frame-room]'))
      const overview = await bounds(page.locator('#overview'))
      const invoice = await bounds(page.locator('#invoice'))
      expectCentered(overview, room, 1280)
      expectCentered(invoice, room, 1120)
      const first = await bounds(page.locator('#overview [data-slot="card"]').first())
      const lastInRow = await page.locator('#overview [data-slot="card"]').evaluateAll((cards) => {
        const [first, ...rest] = cards.map((card) => card.getBoundingClientRect())
        return Math.max(
          first!.right,
          ...rest.filter((card) => card.top === first!.top).map((card) => card.right),
        )
      })
      expect(first.x - overview.x).toBeLessThanOrEqual(4)
      expect(right(overview) - lastInRow).toBeLessThanOrEqual(overview.width * 0.1)
      if (width > 390) expect(first.width).toBeLessThan(overview.width / 2)

      const form = await bounds(page.locator('[data-invoice-form]'))
      const summary = await bounds(page.locator('#invoice [data-slot="card"]').last())
      const input = await bounds(page.getByRole('textbox', { name: 'Reference' }))
      expect(form.x - invoice.x).toBeLessThanOrEqual(4)
      expect(right(invoice) - right(summary)).toBeLessThanOrEqual(invoice.width * 0.1)
      expect(input.width).toBeLessThanOrEqual(448)
      if (width === 390) {
        expect(form.width, 'stacked invoice form width').toBeGreaterThanOrEqual(invoice.width * 0.9)
        expect(summary.width, 'stacked invoice summary width').toBeGreaterThanOrEqual(
          invoice.width * 0.9,
        )
        expect(summary.y).toBeGreaterThanOrEqual(form.y + form.height)
      } else {
        expect(form.width + summary.width, 'combined invoice panel widths').toBeGreaterThanOrEqual(
          invoice.width * 0.9,
        )
        expect(summary.y).toBe(form.y)
        expect(summary.x).toBeGreaterThanOrEqual(right(form))
        expect(summary.width).toBeGreaterThan(invoice.width * 0.25)
      }
      const reading = await bounds(page.locator('#notes'))
      expect(Math.abs(reading.x + reading.width / 2 - (room.x + room.width / 2))).toBeLessThan(2)
      if (width > 390) expect(reading.width).toBeLessThan(720)
      await checkThemeAndOverflow(page, theme, width)
      await page.screenshot({
        path: join(pictures, `page-frames-${width}-${theme}.png`),
        fullPage: true,
      })
    }
    await page.goto(origin + '/settings?groups=10&tab=workspace', { waitUntil: 'networkidle' })
    for (const width of [390, 768, ...widths.slice(1)]) {
      await page.setViewportSize({ width, height: 900 })
      const card = await bounds(page.locator('#workspace-options [data-slot="card"]'))
      const main = await bounds(page.locator('main'))
      expect(main.width).toBeGreaterThan(width * 0.95)
      const label = await bounds(page.getByRole('heading', { name: 'Workspace', exact: true }))
      const note = await bounds(page.getByRole('textbox', { name: 'Note' }))
      const nav = page.getByRole('navigation', { name: 'Settings groups' })
      const workspace = nav.getByRole('link', { name: 'Workspace' })
      await expect(workspace).toHaveAttribute('aria-current', 'page')
      const frame = page.locator('[data-layout-frame="settings"]')
      const settings = await bounds(frame)
      const room = await bounds(frame.locator('..'))
      expectCentered(settings, room, 1040)
      expect(Math.abs(right(settings) - right(card))).toBeLessThan(2)
      expect(note.y).toBeGreaterThanOrEqual(label.y + label.height)
      const row = nav.getByRole('list')
      const rail = await bounds(row)
      if (width === 390) {
        expect(card.y).toBeGreaterThan(rail.y + rail.height)
        expect(await row.evaluate((el) => el.scrollWidth)).toBeGreaterThan(rail.width)
      } else {
        expect(card.y).toBe(rail.y)
        expect(card.x).toBeGreaterThan(right(rail))
        expect(await row.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(rail.width)
        expect(note.x).toBe(label.x)
        expect(note.width).toBeLessThanOrEqual(680)
      }
      await checkThemeAndOverflow(page, theme, width)
      await page.screenshot({
        path: join(pictures, `settings-${width}-${theme}.png`),
        fullPage: true,
      })
      await workspace.focus()
      await page.keyboard.press('Tab')
      const team = nav.getByRole('link', { name: 'Team' })
      await expect(team).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(team).toHaveAttribute('aria-current', 'page')
      await expect(page.getByRole('heading', { name: 'Team', exact: true })).toBeVisible()
      await workspace.click()
      await expect(workspace).toHaveAttribute('aria-current', 'page')
    }
  }
  console.log('check_page_frames: full, split, settings and reading at five widths in both themes')
}
