// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'
import { english, german } from '../.playground/app/ai-settings/labels.ts'
import { diagnostics } from '../app/ai-settings.ts'

export async function checkAiSettings(page: Page) {
  const demo = page.getByRole('region', { name: 'CustomAiSettings' })
  const size = page.viewportSize()!
  for (const [locale, l] of [
    ['en-US', english],
    ['de-DE', german],
  ] as const) {
    await page.emulateMedia({ colorScheme: l === english ? 'light' : 'dark' })
    await page.setViewportSize(l === english ? size : { width: 360, height: 740 })
    await demo.getByRole('combobox', { name: 'Language' }).selectOption(locale)
    const mode = demo.getByLabel(l === english ? 'Scenario' : 'Beispiel')
    const response = demo.getByRole('combobox', {
      name: l === english ? 'Test result' : 'Testergebnis',
    })
    const panel = demo.getByRole('region', { name: l.title, exact: true })
    const button = (name: string) => panel.getByRole('button', { name, exact: true })
    const toggle = panel.getByRole('switch', { name: l.current, exact: true })
    const field = (name: string) => panel.getByLabel(name, { exact: true })
    const key = field(l.key)
    const endpoint = field(l.endpoint)
    const model = field(l.name)
    const status = panel.getByRole('status')
    const test = button(l.test)
    const save = button(l.save)
    const dialog = page.getByRole('dialog', { name: l.confirm })
    let dummy = crypto.randomUUID()
    async function checkKey() {
      expect(
        await page.evaluate(
          (k) =>
            [
              document.body.innerText,
              location.href,
              JSON.stringify(localStorage),
              JSON.stringify(sessionStorage),
              JSON.stringify(history.state),
            ].some((s) => s?.includes(k)),
          dummy,
        ),
      ).toBe(false)
    }
    await mode.selectOption('active')
    await expect(panel).toContainText(l.person)
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await expect(toggle).toBeChecked()
    await expect(key).toHaveValue('')
    await model.fill('Edited')
    await test.press('Enter')
    await expect(status).toHaveText(l.pending)
    await expect(test).toBeDisabled()
    await expect(save).toBeDisabled()
    await expect(status).toHaveText(l.success)
    await expect(demo).toContainText('openai · https://north.example.com/v1 · Edited · ' + l.stored)
    await key.fill(dummy)
    await expect(status).toBeEmpty()
    await field(l.protocol).selectOption('claude')
    await expect(key).toHaveValue('')
    await expect(test).toBeDisabled()
    await expect(save).toBeDisabled()
    await field(l.protocol).selectOption('openai')
    await key.fill(dummy)
    for (const address of [
      'http://localhost:8000/v1',
      'http://north.example.com/v1',
      'https://other.example.com/v1',
      'https://north.example.com/v1/messages',
      'https://north.example.com/v1?x',
    ]) {
      await endpoint.fill(address)
      await expect(key).toHaveValue('')
      await expect(test).toBeDisabled()
      await expect(panel).toContainText(l.address)
    }
    await endpoint.fill('https://custom.example.com/v1')
    await expect(save).toBeDisabled()
    await button(l.preset + ' · West 2').click()
    await expect(field(l.protocol)).toHaveValue('claude')
    await expect(endpoint).toHaveValue('https://west.example.com/v1')
    await key.fill(dummy)
    await button(l.cancel).click()
    await expect(key).toHaveValue('')
    await expect(model).toHaveValue('North 0')
    await button(l.preset + ' · West 2').click()
    await key.fill(dummy)
    for (const value of [...diagnostics.slice(1), diagnostics[0]]) {
      await response.selectOption(value)
      await test.click()
      await expect(status).toHaveText(l[value])
      await expect(toggle).toBeChecked()
      await expect(panel).toContainText('North 0')
      await expect(demo).toContainText('claude · https://west.example.com/v1 · West 2 · ' + l.key)
      await checkKey()
      if (value === 'refused') {
        dummy = crypto.randomUUID()
        await key.fill(dummy)
      }
    }
    const longName = 'West 2 ' + 'x'.repeat(90)
    await model.fill(longName)
    await save.click()
    await expect(toggle).not.toBeChecked()
    await expect(key).toHaveValue('')
    await expect(panel).toContainText('west.example.com · ' + longName)
    await checkKey()
    await toggle.press('Enter')
    await expect(toggle).toBeChecked()
    await page.setViewportSize({ width: 360, height: 740 })
    await button(l.remove).press('Enter')
    await expect(dialog).toContainText(longName)
    await expect(dialog).toContainText('River 3')
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await dialog.getByRole('button', { name: l.cancel }).click()
    await expect(toggle).toBeChecked()
    await button(l.remove).click()
    await dialog.getByRole('button', { name: l.remove }).click()
    if (l === english) await page.setViewportSize(size)
    await expect(panel).toContainText(l.empty)
    await expect(toggle).not.toBeChecked()
    await expect(toggle).toBeEnabled()
    await button(l.selected).click()
    await expect(status).toHaveText(l.success)
    await expect(toggle).not.toBeChecked()
    const hold = demo.getByRole('checkbox', {
      name: l === english ? 'Hold next test result' : 'Nächstes Testergebnis zurückhalten',
    })
    const deliver = demo.getByRole('button', {
      name: l === english ? 'Deliver test result' : 'Testergebnis zustellen',
    })
    for (const duringRequest of [true, false]) {
      await mode.selectOption('organization')
      await expect(panel).toContainText(l.organization)
      await button(l.preset + ' · North 1').click()
      await key.fill(dummy)
      await response.selectOption('refused')
      await hold.click()
      await test.click()
      await expect(status).toHaveText(l.pending)
      await expect(deliver).toBeVisible()
      await mode.selectOption('active')
      await expect(key).toHaveValue('')
      await response.selectOption('success')
      await test.press('Enter')
      if (!duringRequest) await expect(status).toHaveText(l.success)
      await deliver.press('Enter')
      await expect(deliver).toHaveCount(0)
      if (duringRequest) {
        await expect(status).toHaveText(l.pending)
        await expect(test).toBeDisabled()
      }
      await expect(status).toHaveText(l.success)
    }
    const actions = demo.locator('[data-actions]')
    for (const [scenario, checked] of [
      ['viewer', true],
      ['viewerWithoutConsent', false],
    ] as const) {
      await mode.selectOption(scenario)
      await expect(toggle).toBeDisabled()
      await expect(toggle).toBeChecked({ checked })
      await expect(toggle).toHaveAccessibleDescription(/North 0/)
      await expect(toggle).toHaveAccessibleDescription(new RegExp(RegExp.escape(l.viewer)))
      await expect(panel.getByRole('button')).toHaveCount(0)
      await expect(key).toHaveCount(0)
      const before = await actions.getAttribute('data-actions')
      await toggle.dispatchEvent('click')
      await toggle.dispatchEvent('keydown', { key: 'Enter' })
      await expect(actions).toHaveAttribute('data-actions', before!)
      await expect(toggle).toBeChecked({ checked })
    }
    await mode.selectOption('forbidden')
    await expect(panel).toContainText(l.forbidden)
    await expect(test).toHaveCount(0)
    await expect(save).toHaveCount(0)
    await expect(button(l.remove)).toBeEnabled()
    await button(l.remove).click()
    await dialog.getByRole('button', { name: l.remove }).click()
    await expect(panel).toContainText(l.empty)
    await expect(status).toHaveText(l.updated)
    await mode.selectOption('ownOnly')
    await button(l.remove).click()
    await expect(dialog).toContainText(l.none)
    await dialog.getByRole('button', { name: l.cancel }).press('Escape')
    await mode.selectOption('missing')
    await expect(panel).toContainText(l.missing)
    await expect(toggle).toBeDisabled()
    await expect(toggle).toHaveAccessibleDescription(l.none)
    await expect(key).toHaveValue('')
    await mode.selectOption('unavailable')
    await expect(panel).toContainText(l.unavailable)
    await expect(panel).not.toContainText('River')
    await expect(button(l.selected)).toHaveCount(0)
    await mode.selectOption('invalid')
    await expect(panel).toContainText(l.absent)
    await expect(test).toBeDisabled()
    await mode.selectOption('mismatch')
    await expect(panel).toContainText(l.waiting)
    await expect(toggle).toBeDisabled()
    await mode.selectOption('hidden')
    await expect(panel).not.toContainText(l.used)
    await mode.selectOption('unlimited')
    await expect(panel).toContainText(l.unlimited)
    for (const scenario of ['zero', 'exhausted']) {
      await mode.selectOption(scenario)
      await expect(panel).toContainText(l.exhausted)
      await expect(test).toBeDisabled()
      await expect(button(l.selected)).toBeDisabled()
      await expect(button(l.remove)).toBeEnabled()
      const counter = demo.locator('[data-actions]')
      const before = await counter.getAttribute('data-actions')
      await test.dispatchEvent('click')
      await button(l.selected).dispatchEvent('click')
      expect(await counter.getAttribute('data-actions')).toBe(before)
      await toggle.click()
      await expect(toggle).not.toBeChecked()
      await expect(toggle).toBeDisabled()
    }
    await mode.selectOption('local')
    await endpoint.fill('http://localhost:8000/v1')
    await model.fill('Local')
    await key.fill(dummy)
    await expect(test).toBeEnabled()
    await mode.selectOption('failure')
    await save.click()
    await expect(status).toHaveText(l.failed)
    await expect(save).toBeEnabled()
    await expect(toggle).toBeChecked()
    await toggle.press('Space')
    await expect(toggle).toBeDisabled()
    await expect(status).toHaveText(l.failed)
    await expect(toggle).toBeChecked()
    await expect(toggle).toBeEnabled()
  }
  await page.setViewportSize(size)
  await page.emulateMedia({ colorScheme: null })
}
