// SPDX-License-Identifier: Apache-2.0
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page } from '@playwright/test'

const pictures = process.env.UI_SETTINGS_SCREENSHOTS ?? '.playground/.output/settings'
const widths = [390, 768, 1280, 1440, 1920, 2560]
const views = [
  {
    tab: 'general',
    cards: ['account', 'appearance', 'delete', 'notes', 'notifications', 'debits'],
  },
  { tab: 'ai', cards: ['models'] },
]
const closeTo = (actual: number, expected: number, label: string) =>
  expect(Math.abs(actual - expected), label).toBeLessThanOrEqual(1)

export async function checkWideSettings(page: Page, origin: string) {
  await page.setViewportSize({ width: 2560, height: 900 })
  for (const [tab, cardId, labelSelector] of [
    ['general', 'notifications', 'label[for]'],
    ['ai', 'models', 'header h2'],
  ] as const) {
    await page.goto(origin + '/settings?groups=10&tab=' + tab)
    const frame = page.locator('[data-layout-frame="settings"]')
    const card = page.locator('#' + cardId)
    const control = card.getByRole('switch').first()
    const label = card.locator(labelSelector).first()
    await expect(control).toBeVisible()
    const outer = (await frame.boundingBox())!
    const box = (await card.boundingBox())!
    const toggle = (await control.boundingBox())!
    const text = (await label.boundingBox())!
    const problems = [
      outer.width > 881 && `settings width ${outer.width}px exceeds 880px`,
      box.width > outer.width + 1 && 'card is wider than its frame',
      toggle.x < text.x || toggle.x - text.x > box.width
        ? 'switch is outside the card width measured from its label'
        : false,
      toggle.x + toggle.width > box.x + box.width + 1 && 'switch overflows its card',
    ].filter(Boolean)
    if (tab === 'general') {
      const body = (await card.locator('[data-slot="card-content"]').boundingBox())!
      const heading = (await card.getByRole('heading', { level: 2 }).boundingBox())!
      if (body.y < heading.y + heading.height || Math.abs(body.width - box.width) > 2)
        problems.push('settings body must span the card below its heading')
      if (Math.abs(body.x + body.width - 20 - toggle.x - toggle.width) > 1)
        problems.push('switch must align to the right edge of the card body')
    }
    expect(problems, tab + ' settings at 2560px').toEqual([])
  }
}

export async function checkSettingsLayout(page: Page, origin: string) {
  mkdirSync(pictures, { recursive: true })
  const initialSize = page.viewportSize()!
  for (const amountFirst of [true, false]) {
    await page.goto(origin + '/settings?layout=review&tab=general')
    const debits = page.locator('#debits')
    const amount = debits.getByRole('spinbutton', { name: 'Amount' })
    const duplicate = debits.getByRole('switch', { name: 'Possible duplicate' })
    const status = debits.getByRole('status')
    const changeAmount = () => amount.press('ArrowUp')
    const toggleDuplicate = () => duplicate.press('Space')
    await expect(status).toHaveCount(0)
    for (const change of amountFirst
      ? [changeAmount, toggleDuplicate, changeAmount]
      : [toggleDuplicate, changeAmount, toggleDuplicate]) {
      await change()
      await expect(status).toHaveText('Changes saved.')
    }
    await page.getByRole('switch', { name: 'Bank consent expires soon' }).press('Space')
    await expect(status).toHaveCount(0)
    await expect(page.locator('#bank').getByRole('status')).toHaveText('Changes saved.')
  }
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme })
    await checkWideSettings(page, origin)
    await page.goto(origin + '/account')
    const accountFrame = page.locator('[data-ui-account-page] [data-layout-frame="settings"]')
    await expect(accountFrame.getByRole('heading', { name: 'Your account' })).toBeVisible()
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      const { frame, room } = await accountFrame.evaluate((element) => {
        const { left, right, width } = element.getBoundingClientRect()
        const { left: roomLeft, right: roomRight } = element.parentElement!.getBoundingClientRect()
        return { frame: { left, right, width }, room: { left: roomLeft, right: roomRight } }
      })
      expect(frame.width).toBeLessThanOrEqual(881)
      closeTo((frame.left + frame.right) / 2, (room.left + room.right) / 2, 'account center')
    }

    const baseline = new Map<number, { left: number; right: number }>()
    for (const { tab, cards } of views) {
      await page.goto(origin + '/settings?deletion=general&groups=10&layout=demo&tab=' + tab, {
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
          const controls = await page.locator('#debits').evaluate((card) => {
            const amount = card.querySelector('input[type="number"]')!.getBoundingClientRect()
            const toggle = card.querySelector('#balance-alert')!.getBoundingClientRect()
            return {
              amountRight: amount.right,
              toggleLeft: toggle.left,
              centerDelta: toggle.y + toggle.height / 2 - (amount.y + amount.height / 2),
            }
          })
          expect(controls.toggleLeft, name).toBeGreaterThanOrEqual(controls.amountRight)
          closeTo(controls.centerDelta, 0, name)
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
          expect(new Set(groups).size).toBe(3)
          const test = page.getByRole('button', { name: 'Test selected model' })
          const usage = page.getByText(/^Tokens today/)
          const operator = page
            .getByRole('heading', { name: 'Operator model' })
            .locator('../..')
            .locator('..')
          await expect(operator.getByText(/^Tokens today/)).toBeVisible()
          await expect(operator.getByRole('button', { name: 'Test selected model' })).toBeVisible()
          const toggle = (await page.getByRole('switch', { name: 'Selected model' }).boundingBox())!
          const disclosure = (await page
            .getByRole('region', { name: 'What does the model receive?' })
            .boundingBox())!
          expect(toggle.y + toggle.height).toBeLessThan(disclosure.y)
          await expect(
            page
              .locator('header')
              .filter({ has: page.getByRole('switch', { name: 'Selected model' }) })
              .getByRole('region', { name: 'What does the model receive?' }),
          ).toBeVisible()
          const slider = await page.getByRole('slider', { name: 'Minimum score' }).boundingBox()
          const label = await page.locator('label[for=category-score]').boundingBox()
          expect(slider!.x).toBeGreaterThan(label!.x + label!.width)
          expect(disclosure.y).toBeLessThan((await usage.boundingBox())!.y)
          await expect(test).toBeVisible()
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
    await page.setViewportSize({ width: 390, height: 900 })
    for (const scope of ['person', 'household']) {
      await page.goto(origin + '/settings?layout=review&tab=ai&lang=de-DE&scope=' + scope)
      const operator = page.getByRole('heading', { name: 'Modell des Betreibers' })
      const empty = page.getByText('Kein eigenes Modell gespeichert.', { exact: true })
      const facts = operator.locator('../..').locator('dl')
      await expect(facts.locator('dt')).toHaveText([
        'Modellname',
        'Basisadresse',
        'Standort',
        'Token heute',
        'Tageslimit',
      ])
      await expect(facts).toContainText('river.example.com')
      for (const [locator, word] of [
        [operator, 'Betreibers'],
        [empty, 'gespeichert.'],
      ] as const) {
        expect(
          await locator.evaluate((element, value) => {
            const text = element.firstChild!
            const start = text.textContent!.indexOf(value)
            const range = document.createRange()
            range.setStart(text, start)
            range.setEnd(text, start + value.length)
            return range.getClientRects().length
          }, word),
          `${word} at 390px in ${theme} (${scope})`,
        ).toBe(1)
      }
      expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(390)
    }
  }
  await page.goto(origin + '/settings?groups=10&tab=ai')
  const more = page.locator('summary').filter({ hasText: 'How is data prepared?' })
  await more.press('Enter')
  await expect(
    page.getByText('The provider receives your question and the selected text.'),
  ).toBeVisible()
  await more.press('Enter')
  const score = page.getByRole('slider', { name: 'Minimum score' })
  const value = page.locator('[data-category-score]')
  await score.focus()
  await page.keyboard.press('Home')
  await expect(value).toHaveText('0')
  await page.keyboard.press('ArrowRight')
  await expect(value).toHaveText('1')
  await page.keyboard.press('End')
  await expect(value).toHaveText('100')
  await expect(page.getByRole('status').filter({ hasText: 'Settings updated.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Household', exact: true }).click()
  await expect(page.getByText('One approval pending')).toBeVisible()
  const householdSwitch = page.getByRole('switch', { name: 'Selected model' })
  await expect(householdSwitch).not.toBeChecked()
  expect((await householdSwitch.boundingBox())!.y).toBeLessThan(
    (await page.getByRole('region', { name: 'What does the model receive?' }).boundingBox())!.y,
  )
  await expect(value).toHaveText('90')
  await score.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(value).toHaveText('89')
  await page.getByRole('link', { name: 'For me', exact: true }).click()
  await expect(value).toHaveText('100')
  await expect(page.getByText('One approval pending')).toHaveCount(0)
  await page.getByRole('link', { name: 'Household', exact: true }).click()
  await expect(value).toHaveText('89')
  await page.setViewportSize(initialSize)
  await page.emulateMedia({ colorScheme: null })
}
