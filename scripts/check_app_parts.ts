// SPDX-License-Identifier: Apache-2.0
import { expect, type Page } from '@playwright/test'

export async function checkAppParts(page: Page) {
  const row = page.getByRole('button', { name: 'Example Company' })
  const panel = page.getByRole('dialog', { name: 'Example Company' })
  await expect(page.getByText('Daily balance', { exact: true })).toBeVisible()
  const mark = await row.evaluate((button) => {
    const icon = button.parentElement?.previousElementSibling?.firstElementChild
    return icon ? getComputedStyle(icon).backgroundColor : null
  })
  const due = await page.getByText('5 January', { exact: true }).boundingBox()
  const next = await page.getByText('8 January', { exact: true }).boundingBox()
  expect(due?.x).toBe(next?.x)
  const amount = await page.getByText('+€1,220.00', { exact: true }).boundingBox()
  const accept = await page.getByRole('button', { name: 'Accept', exact: true }).boundingBox()
  expect(accept!.x).toBeGreaterThan(amount!.x + amount!.width)
  expect(accept!.y).toBeLessThan(amount!.y + amount!.height)
  await row.press('Enter')
  await expect(page).toHaveURL(/[?]transaction=studio$/)
  await expect(panel).toBeVisible()
  expect(mark).toBeTruthy()
  expect(mark).not.toBe('rgba(0, 0, 0, 0)')
  await expect(panel.getByText('EC', { exact: true })).toHaveCSS('background-color', mark!)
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
  const weekly = page.getByRole('radio', { name: /Weekly/ })
  await expect(weekly).toBeDisabled()
  await page.getByText('Weekly', { exact: true }).click({ force: true })
  await expect(weekly).not.toBeChecked()
  await expect(monthly).toBeChecked()
  await monthly.press('ArrowRight')
  await expect(page.getByRole('radio', { name: /Yearly/ })).toBeChecked()

  await page.getByRole('button', { name: 'View options' }).press('Enter')
  await page.getByRole('menuitemradio', { name: 'Amount' }).click()
  await page.getByRole('button', { name: 'View options' }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Amount' })).toBeChecked()
  await page.keyboard.press('Escape')

  const bank = page.getByRole('button', { name: /North Bank/ })
  const logo = page.locator('img[src="/north-bank.svg"]')
  await expect(logo).toBeVisible()
  expect(await logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  const tone = await logo.evaluate((image) => {
    const style = getComputedStyle(image.parentElement!)
    image.style.backgroundColor = 'var(--mark-teal)'
    const expected = getComputedStyle(image).backgroundColor
    image.style.removeProperty('background-color')
    return { actual: style.backgroundColor, expected }
  })
  expect(tone.expected).not.toBe('rgba(0, 0, 0, 0)')
  expect(tone.actual).toBe(tone.expected)
  await page.getByRole('button', { name: 'Renew' }).press('Enter')
  await expect(page.getByRole('button', { name: 'Renew' })).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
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
  await expect(page.getByText('Due 5 January', { exact: true })).toBeVisible()
  await expect(page.getByText('Category Salary', { exact: true })).toBeVisible()
}
