// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'

export async function checkAppParts(page: Page) {
  const row = page.getByRole('button', { name: 'Studio rental' })
  const panel = page.getByRole('dialog', { name: 'Studio rental' })
  await expect(page.getByText('Daily balance', { exact: true })).toBeVisible()
  const mark = await row.evaluate((button) => {
    const icon = button.parentElement?.previousElementSibling?.firstElementChild
    return icon ? getComputedStyle(icon).backgroundColor : null
  })
  await row.press('Enter')
  await expect(page).toHaveURL(/[?]transaction=studio$/)
  await expect(panel).toBeVisible()
  expect(mark).toBeTruthy()
  await expect(panel.getByText('SR', { exact: true })).toHaveCSS('background-color', mark!)
  expect(await panel.evaluate((element) => element.contains(document.activeElement))).toBe(true)
  await page.goBack()
  await expect(panel).toBeHidden()
  await expect(row).toBeFocused()
  await page.goForward()
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Close details' }).click()
  await expect(page).toHaveURL(/\/app-parts$/)

  await page.getByRole('button', { name: 'Accept', exact: true }).click()
  await expect(page.getByText('Reviewed')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  const monthly = page.getByRole('radio', { name: /Monthly/ })
  await expect(monthly).toBeChecked()
  await monthly.press('ArrowRight')
  await expect(page.getByRole('radio', { name: /Yearly/ })).toBeChecked()

  await page.getByRole('button', { name: 'View options' }).press('Enter')
  await page.getByRole('menuitemradio', { name: 'Amount' }).click()
  await page.getByRole('button', { name: 'View options' }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Amount' })).toBeChecked()
  await page.keyboard.press('Escape')

  const bank = page.getByRole('button', { name: /North Bank/ })
  await bank.click()
  await expect(page).toHaveURL(/[?]connection=north-bank$/)
  await page.keyboard.press('Escape')
  await expect(bank).toBeFocused()
  await page.getByRole('button', { name: /Connect a bank/ }).click()
  await expect(page.getByRole('dialog', { name: 'Connect a bank' })).toBeVisible()

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(new URL('/app-parts?transaction=studio', page.url()).href)
  await expect(panel).toBeVisible()
  await expect(panel).toHaveCSS('animation-name', 'none')
  expect(await panel.boundingBox()).toMatchObject({ width: 390, x: 0 })
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/app-parts$/)
  await expect(row).toBeFocused()
}
