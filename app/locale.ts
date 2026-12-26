// SPDX-License-Identifier: Apache-2.0

// The language a visitor chose. It is stored only after a choice, in the local storage, without a
// cookie. Without a choice the language of the browser decides, else the default of the site.
import { localeKey } from './locale-key.ts'

export { localeKey }

/** Stores the language the visitor picked. A blocked storage is ignored. */
export function storeLocale(code: string): void {
  try {
    window.localStorage.setItem(localeKey, code)
  } catch {
    // The browser blocks the storage. The path still carries the language.
  }
}

/**
 * The stored choice when it is one of `codes`, else the first match of the languages of the browser,
 * the exact tag first and then the same primary subtag, else `fallback`. For code in the browser.
 * The script of the start page (start-page.ts) follows the same order.
 */
export function preferredLocale<Code extends string>(codes: readonly Code[], fallback: Code): Code {
  let stored: string | null = null
  try {
    stored = window.localStorage.getItem(localeKey)
  } catch {
    // The browser blocks the storage. The language of the browser decides.
  }
  const choice = codes.find((code) => code === stored)
  if (choice) return choice
  const primary = (tag: string) => tag.toLowerCase().split('-')[0]
  for (const tag of navigator.languages) {
    const match =
      codes.find((code) => code.toLowerCase() === tag.toLowerCase()) ??
      codes.find((code) => primary(code) === primary(tag))
    if (match) return match
  }
  return fallback
}
