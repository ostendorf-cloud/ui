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
      const first = await bounds(page.locator('#overview [data-slot="card"]').first())
      const lastInRow = await page.locator('#overview [data-slot="card"]').evaluateAll((cards) => {
        const [first, ...rest] = cards.map((card) => card.getBoundingClientRect())
        return Math.max(
          first!.right,
          ...rest.filter((card) => card.top === first!.top).map((card) => card.right),
        )
      })
      expect(first.x - room.x).toBeLessThanOrEqual(4)
      expect(right(room) - lastInRow).toBeLessThanOrEqual(room.width * 0.1)
      if (width > 390) expect(first.width).toBeLessThan(room.width / 2)

      const form = await bounds(page.locator('[data-invoice-form]'))
      const summary = await bounds(page.locator('#invoice [data-slot="card"]').last())
      const input = await bounds(page.getByRole('textbox', { name: 'Reference' }))
      expect(form.x - room.x).toBeLessThanOrEqual(4)
      expect(right(room) - right(summary)).toBeLessThanOrEqual(room.width * 0.1)
      expect(input.width).toBeLessThanOrEqual(448)
      if (width === 390) {
        expect(form.width, 'stacked invoice form width').toBeGreaterThanOrEqual(room.width * 0.9)
        expect(summary.width, 'stacked invoice summary width').toBeGreaterThanOrEqual(
          room.width * 0.9,
        )
        expect(summary.y).toBeGreaterThanOrEqual(form.y + form.height)
      } else {
        expect(form.width + summary.width, 'combined invoice panel widths').toBeGreaterThanOrEqual(
          room.width * 0.9,
        )
        expect(summary.y).toBe(form.y)
        expect(summary.x).toBeGreaterThanOrEqual(right(form))
        expect(summary.width).toBeGreaterThan(room.width * 0.25)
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
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      const card = await bounds(page.locator('#workspace-options [data-slot="card"]'))
      const main = await bounds(page.locator('main'))
      expect(main.width).toBeGreaterThan(width * 0.95)
      const label = await bounds(page.getByRole('heading', { name: 'Workspace', exact: true }))
      const note = await bounds(page.getByRole('textbox', { name: 'Note' }))
      const nav = page.getByRole('navigation', { name: 'Settings groups' })
      const workspace = nav.getByRole('link', { name: 'Workspace' })
      await expect(workspace).toHaveAttribute('aria-current', 'page')
      expect(card.width / main.width).toBeGreaterThan(width === 390 ? 0.9 : 0.77)
      expect(right(main) - right(card)).toBeLessThanOrEqual(20)
      if (width === 390) {
        expect(note.y).toBeGreaterThan(label.y)
      } else {
        const row = nav.getByRole('list')
        const rail = await bounds(row)
        expect(card.y).toBe(rail.y)
        expect(card.x).toBeGreaterThan(right(rail))
        expect(await row.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(rail.width)
        expect(note.x).toBeGreaterThan(right(label))
        expect(note.width).toBeLessThanOrEqual(680)
      }
      await checkThemeAndOverflow(page, theme, width)
      await page.screenshot({
        path: join(pictures, `settings-${width}-${theme}.png`),
        fullPage: true,
      })
    }
    const nav = page.getByRole('navigation', { name: 'Settings groups' })
    const workspace = nav.getByRole('link', { name: 'Workspace' })
    await workspace.focus()
    await page.keyboard.press('Tab')
    const team = nav.getByRole('link', { name: 'Team' })
    await expect(team).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(team).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { name: 'Team', exact: true })).toBeVisible()
  }
  console.log('check_page_frames: full, split, settings and reading at five widths in both themes')
}
