// SPDX-License-Identifier: Apache-2.0
import { colorModeKey } from '../color-mode'

// Stores a choice of the color mode at once. @nuxtjs/color-mode 4.2.0 stores it only in an idle
// callback after hydration, so a reload before that loses the choice, and it does not store a choice
// made while a page forces its mode. The watcher is not immediate: before the app is mounted, the
// preference can still be the default and would replace the stored choice.
export default defineNuxtPlugin(() => {
  const colorMode = useColorMode()
  let changed = false

  function store() {
    try {
      window.localStorage.setItem(colorModeKey, colorMode.preference)
    } catch {
      // The browser blocks the storage. The choice then lasts until the page is left.
    }
  }

  watch(
    () => colorMode.preference,
    () => {
      changed = true
      store()
    },
    { flush: 'sync' },
  )

  // The idle callback of the module writes the preference it saw last. It ignores a choice made on a
  // page that forces its mode, so it would put the old one back. This callback runs after it.
  onNuxtReady(() => {
    if (changed) store()
  })
})
