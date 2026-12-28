// SPDX-License-Identifier: Apache-2.0
import { colorModeKey } from '../color-mode'

// Stores a choice of the color mode at once and removes the entry when the choice is system, because
// a missing entry means system. @nuxtjs/color-mode 4.2.0 stores an early choice only in an idle
// callback after hydration, so a reload before that loses the choice, and it does not store a choice
// made while a page forces its mode. The watcher is not immediate: before the app is mounted, the
// preference can still be the default and would replace the stored choice.
export default defineNuxtPlugin(() => {
  const colorMode = useColorMode()
  let changed = false

  function store() {
    try {
      if (colorMode.preference === 'system') window.localStorage.removeItem(colorModeKey)
      else window.localStorage.setItem(colorModeKey, colorMode.preference)
    } catch {
      // The browser blocks the storage. The choice then lasts until the page is left.
    }
  }

  // The watcher of the module writes system as well. It runs before the flush, this one after it.
  watch(
    () => colorMode.preference,
    (preference) => {
      // A settings page can change the choice while no theme switch is mounted.
      document.documentElement.dataset.themePreference = preference
      changed = true
      store()
    },
    { flush: 'post' },
  )

  // The idle callback of the module writes an early choice again, also system. This one runs after it.
  onNuxtReady(() => {
    if (changed) store()
  })
})
