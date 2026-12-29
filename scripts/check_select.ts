// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'

export async function checkSelectKeyboard(page: Page) {
  const native = page.getByLabel('Category', { exact: true })
  await expect(native).toHaveJSProperty('tagName', 'SELECT')
  await expect(native.locator('option')).toHaveCount(10)
  await expect(native.locator('optgroup')).toHaveAttribute('label', 'Mobility')
  await expect(native).toHaveAccessibleDescription('Choose what the expense was for.')
  await native.selectOption('rent')
  await expect(native).toHaveValue('rent')

  const select = page.getByRole('combobox', { name: 'Ausgabenkategorie' })
  const list = page.getByRole('listbox', { name: 'Ausgabenkategorie' })
  await expect(select).toHaveAttribute('aria-invalid', 'true')
  await expect(select).toHaveAccessibleDescription(
    'Wofür hast du das Geld ausgegeben? Prüfe die gewählte Kategorie.',
  )
  await expect(select).toHaveValue('Nahverkehr')
  await expect(page.getByRole('combobox', { name: 'Locked category' })).toBeDisabled()

  const english = page.getByRole('combobox', { name: 'Expense category' })
  await english.focus()
  await page.keyboard.press('Tab')
  await expect(select).toBeFocused()
  await expect(select).not.toHaveCSS('box-shadow', 'none')
  const styleCount = await page.locator('style').count()
  await page.keyboard.press('Enter')
  await expect(list.getByRole('option')).toHaveCount(11)
  await expect(page.locator('style')).toHaveCount(styleCount)
  const transit = list.getByRole('option', { name: 'Nahverkehr' })
  await expect(transit).toHaveAttribute('aria-selected', 'true')
  await expect(transit.locator('[data-slot="combobox-item-indicator"]')).toBeVisible()

  await page.keyboard.type('MOBILITAT')
  const mobility = list.getByRole('group', { name: 'Mobilität' })
  await expect(mobility.getByRole('option')).toHaveCount(3)
  await expect(mobility.getByRole('option', { name: 'Parken' })).toBeDisabled()
  await page.keyboard.press('ArrowDown')
  const bike = mobility.getByRole('option', { name: 'Fahrrad' })
  await expect(select).toHaveAttribute('aria-activedescendant', (await bike.getAttribute('id'))!)
  await page.keyboard.press('Enter')
  await expect(list).toBeHidden()
  await expect(select).toHaveValue('Fahrrad')
  await expect(select).toBeFocused()

  await page.keyboard.type('nahverkehr')
  await expect(select).toHaveValue('nahverkehr')
  await expect(list.getByRole('option')).toHaveText('Nahverkehr')
  await page.keyboard.type('xyz')
  await expect(list.getByRole('option')).toHaveCount(0)
  await expect(
    page.getByRole('status').filter({ hasText: 'Keine Kategorien gefunden.' }),
  ).toBeAttached()
  await expect(list.getByText('Keine Kategorien gefunden.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  await expect(select).toHaveValue('Fahrrad')
  await expect(select).toBeFocused()

  await page.keyboard.type('KEINE')
  await expect(list.getByRole('option')).toHaveText('Keine Kategorie')
  await page.keyboard.press('Enter')
  await expect(list).toBeHidden()
  await expect(select).toHaveValue('Keine Kategorie')

  await page.keyboard.press('ArrowUp')
  await expect(list).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()

  await english.focus()
  await page.keyboard.type('xyz')
  await expect(page.getByRole('listbox', { name: 'Expense category' })).toContainText(
    'No categories found.',
  )
  await page.keyboard.press('Escape')
  await expect(english).toHaveValue('Public transit')
}

export async function checkSelectTouch(page: Page) {
  const select = page.getByRole('combobox', { name: 'Ausgabenkategorie' })
  const list = page.getByRole('listbox', { name: 'Ausgabenkategorie' })
  await expect(select).toHaveCSS('height', '44px')
  await select.tap()
  await expect(select).toBeFocused()
  const viewport = page.viewportSize()!
  await page.setViewportSize({ width: viewport.width, height: 330 })
  await select.fill('FAHRRAD')
  const bike = list.getByRole('option', { name: 'Fahrrad' })
  await expect(bike).toHaveCSS('min-height', '44px')
  await expect(bike).toBeInViewport({ ratio: 1 })
  await bike.tap()
  await expect(list).toBeHidden()
  await expect(select).toHaveValue('Fahrrad')
}
