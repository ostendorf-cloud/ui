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
    const en = l === english
    await page.emulateMedia({ colorScheme: en ? 'light' : 'dark' })
    await page.setViewportSize(en ? size : { width: 360, height: 740 })
    await demo.getByRole('combobox', { name: /^(Language|Sprache)$/ }).selectOption(locale)
    const mode = page.getByLabel(en ? 'Scenario' : 'Beispiel')
    const response = page.getByLabel(en ? /^Test result/ : /^Testergebnis/)
    const panel = demo.getByRole('region', { name: l.title, exact: true })
    const toggle = panel.getByRole('switch', { name: l.current })
    const editor = page.getByRole('dialog', { name: l.draft })
    const field = (name: string) => editor.getByLabel(name, { exact: true })
    const button = (name: string) => editor.getByRole('button', { name, exact: true })
    const key = field(l.key)
    const endpoint = field(l.endpoint)
    const model = field(l.name)
    const test = button(l.test)
    const save = button(l.save)
    const actions = page.locator('[data-actions]')
    const dummy = crypto.randomUUID()
    const launch = panel.getByRole('button', {
      name: /^(Edit model|Bearbeiten|Connect|Verbinden)$/,
    })
    const consent = page.getByRole('dialog', { name: l.enable })
    const remove = page.getByRole('dialog', { name: l.confirm })
    const selectedTest = panel.getByRole('button', { name: l.selected, exact: true })
    async function setScenario(scenario: string) {
      await mode.evaluate((select: HTMLSelectElement, value) => {
        select.value = value
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }, scenario)
    }

    await setScenario('active')
    await expect(toggle).toBeChecked()
    await expect(panel).toContainText('river.example.com')
    await expect(panel).not.toContainText('https://')
    await expect(panel).not.toContainText('river.example.com/v1')
    await expect(panel).toContainText('Kim')
    expect(await panel.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
    await launch.press('Enter')
    await expect(key).toHaveValue('')
    await model.fill('Edited')
    await test.press('Enter')
    await Promise.all([
      expect(editor.getByRole('status')).toHaveText(l.pending),
      expect(test).toBeDisabled(),
      expect(save).toBeDisabled(),
    ])
    await expect(editor.getByRole('status')).toHaveText(l.success)
    await expect(actions).toHaveText('openai · https://north.example.com/v1 · Edited · ' + l.stored)

    await key.fill(dummy)
    await field(l.protocol).selectOption('claude')
    await expect(key).toHaveValue('')
    await expect(test).toBeDisabled()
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
      await expect(editor).toContainText(l.address)
    }
    await button(l.preset + ' · West 2').click()
    await key.fill(dummy)
    await button(l.cancel).click()
    await expect(editor).toBeHidden()
    await expect(launch).toBeFocused()
    await launch.click()
    await expect(key).toHaveValue('')
    await expect(model).toHaveValue('North 0')

    await button(l.preset + ' · West 2').click()
    await key.fill(dummy)
    for (const value of [...diagnostics.slice(1), diagnostics[0]]) {
      await response.evaluate((select: HTMLSelectElement, result) => {
        select.value = result
        select.dispatchEvent(new Event('change', { bubbles: true }))
      }, value)
      await test.click()
      await expect(editor.getByRole('status')).toHaveText(l[value])
    }
    const longName = 'West 2 ' + 'x'.repeat(90)
    await model.fill(longName)
    await save.click()
    await expect(editor).toBeHidden()
    await expect(toggle).not.toBeChecked()
    await expect(panel).toContainText(longName)
    await selectedTest.click()
    await expect(panel.getByRole('status')).toHaveText(l.success)
    expect(
      await page.evaluate(
        (k) =>
          [
            document.body.innerText,
            location.href,
            JSON.stringify(localStorage),
            JSON.stringify(sessionStorage),
            JSON.stringify(history.state),
          ].some((value) => value.includes(k)),
        dummy,
      ),
    ).toBe(false)

    const count = await actions.getAttribute('data-actions')
    await toggle.press('Enter')
    await expect(consent).toContainText('West')
    await expect(consent).not.toContainText('west.example.com')
    expect(await actions.getAttribute('data-actions')).toBe(count)
    await consent.getByRole('button', { name: l.cancel }).click()
    await expect(toggle).toBeFocused()
    await expect(toggle).not.toBeChecked()
    await toggle.press('Enter')
    await consent.getByRole('button', { name: l.enable }).click()
    await expect(toggle).toBeChecked()

    await launch.click()
    await button(l.remove).click()
    await expect(remove).toContainText(longName)
    await expect(remove).toContainText('River 3')
    expect(await remove.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
      true,
    )
    await remove.getByRole('button', { name: l.cancel }).click()
    await button(l.remove).click()
    await remove.getByRole('button', { name: l.remove }).click()
    await expect(editor).toBeHidden()
    await expect(panel).toContainText(l.empty)
    await expect(toggle).not.toBeChecked()
    await selectedTest.click()
    await expect(panel.getByRole('status')).toHaveText(l.success)
    await expect(toggle).not.toBeChecked()

    const hold = demo.getByRole('checkbox', {
      name: en ? 'Hold next test result' : 'Nächstes Testergebnis zurückhalten',
    })
    const deliver = demo.getByRole('button', {
      name: en ? 'Deliver test result' : 'Testergebnis zustellen',
    })
    await setScenario('operator')
    for (const protocol of ['openai', 'claude']) {
      await launch.click()
      await field(l.protocol).selectOption(protocol)
      await endpoint.fill('https://custom.example.com/v1')
      await model.fill('Notes')
      await key.fill(dummy)
      await save.click()
      await expect(editor).toBeHidden()
      await toggle.click()
      await expect(consent).toContainText('Custom ·')
      await expect(consent).not.toContainText('custom.example.com')
      await consent.getByRole('button', { name: l.cancel }).click()
    }

    await setScenario('active')
    await hold.click()
    await launch.click()
    await button(l.preset + ' · West 2').click()
    await key.fill(dummy)
    await test.click()
    await expect(editor.getByRole('status')).toHaveText(l.pending)
    await page.keyboard.press('Escape')
    await expect(editor).toBeHidden()
    await deliver.click()
    await expect(panel).toContainText('North 0')
    await expect(panel.getByRole('status')).toBeEmpty()
    await expect(selectedTest).toBeEnabled()

    await hold.click()
    await response.selectOption('refused')
    await launch.click()
    await button(l.preset + ' · North 1').click()
    await key.fill(dummy)
    await test.click()
    await expect(editor.getByRole('status')).toHaveText(l.pending)
    await setScenario('organization')
    await expect(editor).toBeHidden()
    await response.selectOption('success')
    await selectedTest.click()
    await expect(panel.getByRole('status')).toHaveText(l.success)
    await deliver.click()
    await expect(panel.getByRole('status')).toHaveText(l.success)

    const area = (label: string) => panel.getByRole('listitem').filter({ hasText: label })
    const personal = area(en ? 'Personal area' : 'Persönlicher Bereich')
    const household = area(en ? 'Household' : 'Haushalt')
    const personalSwitch = personal.getByRole('switch', {
      name: en ? 'Personal area' : 'Persönlicher Bereich',
    })
    const householdSwitch = household.getByRole('switch', { name: en ? 'Household' : 'Haushalt' })
    await toggle.click()
    await consent.getByRole('button', { name: l.enable }).click()
    await expect(toggle).toBeChecked()
    await expect(personalSwitch).not.toBeChecked()
    await expect(householdSwitch).toBeChecked()
    await householdSwitch.press('Space')
    await expect(householdSwitch).not.toBeChecked()
    await expect(toggle).toBeChecked()
    await setScenario('operator')
    await expect(householdSwitch).toBeDisabled()
    await expect(household).toContainText('Kim')
    await expect(personalSwitch).toBeChecked()
    await personalSwitch.click()
    await expect(personalSwitch).not.toBeChecked()
    await expect(householdSwitch).not.toBeChecked()

    for (const [scenario, checked] of [
      ['viewer', true],
      ['viewerWithoutConsent', false],
    ] as const) {
      await setScenario(scenario)
      await expect(toggle).toBeDisabled()
      await expect(toggle).toBeChecked({ checked })
      await expect(launch).toHaveCount(0)
      await expect(
        panel.getByRole('region', { name: en ? 'Who uses it?' : 'Für wen?' }),
      ).toHaveCount(0)
    }
    await setScenario('restricted')
    await expect(toggle).toBeDisabled()
    await expect(panel).toContainText(l.unavailable)
    await expect(panel).toContainText(l.forbidden)
    await expect(panel.getByRole('heading', { name: l.operator })).toHaveCount(0)
    await expect(panel.getByRole('heading', { name: l.own })).toHaveCount(0)
    await setScenario('invalid')
    await expect(panel).toContainText(l.invalid)
    await expect(toggle).not.toBeChecked()
    await expect(personalSwitch).not.toBeChecked()
    await setScenario('forbidden')
    await expect(panel).toContainText(l.forbidden)
    await expect(toggle).not.toBeChecked()
    await expect(personalSwitch).not.toBeChecked()
    await expect(launch).toHaveCount(0)
    await panel.getByRole('button', { name: l.remove }).click()
    const removal = page.getByRole('dialog', { name: l.remove, exact: true })
    await expect(removal.getByRole('button', { name: l.test })).toHaveCount(0)
    await removal.getByRole('button', { name: l.remove }).click()
    await remove.getByRole('button', { name: l.remove }).click()
    await expect(editor).toBeHidden()
    await expect(panel.getByRole('heading', { name: l.own })).toHaveCount(0)
    for (const scenario of ['missing', 'unavailable'] as const) {
      await setScenario(scenario)
      await expect(panel).toContainText(l[scenario])
      await expect(toggle).toBeDisabled()
      await expect(panel.getByRole('heading', { name: l.operator })).toHaveCount(0)
      await expect(selectedTest).toHaveCount(0)
      await expect(panel.getByText(l.used, { exact: false })).toHaveCount(1)
    }
    await setScenario('mismatch')
    await expect(panel).toContainText(l.waiting)
    await expect(toggle).toBeDisabled()
    await setScenario('hidden')
    await expect(panel).not.toContainText(l.used)
    await setScenario('unlimited')
    await expect(panel).toContainText(l.unlimited)
    for (const scenario of ['zero', 'exhausted']) {
      await setScenario(scenario)
      await expect(panel).toContainText(l.exhausted)
      await expect(selectedTest).toBeDisabled()
      await launch.click()
      await expect(test).toBeDisabled()
      await expect(button(l.remove)).toBeEnabled()
      await button(l.cancel).click()
      await toggle.click()
      await expect(toggle).not.toBeChecked()
      await expect(toggle).toBeDisabled()
    }
    await setScenario('local')
    await launch.click()
    await endpoint.fill('http://localhost:8000/v1')
    await model.fill('Local')
    await key.fill(dummy)
    await expect(test).toBeEnabled()
    await setScenario('failure')
    await launch.click()
    await save.click()
    await expect(editor.getByRole('status')).toHaveText(l.failed)
    await expect(save).toBeEnabled()
    await button(l.cancel).click()
    await expect(toggle).toBeChecked()
    await toggle.press('Space')
    await expect(panel.getByRole('status')).toHaveText(l.failed)
    await expect(toggle).toBeChecked()
  }
  await page.setViewportSize(size)
  await page.emulateMedia({ colorScheme: null })
}
