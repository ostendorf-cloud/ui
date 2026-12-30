// SPDX-License-Identifier: Apache-2.0
import type { Page } from '@playwright/test'

/** Visit each URL once per theme and throw one error with all layout findings. */
export function checkLayout(
  page: Page,
  urls: readonly string[],
  ready?: (page: Page, url: string, theme: 'light' | 'dark') => Promise<void>,
): Promise<void>

/** Report account parts rendered outside CustomAccountPage or its panels. */
export function checkAccountPlacement(page: Page): Promise<void>
