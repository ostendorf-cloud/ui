// SPDX-License-Identifier: Apache-2.0
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'

// The layer is a directory of source files. An app that extends it reads them in place,
// also from node_modules, so every path is built from the location of this file.
const appDir = fileURLToPath(new URL('./app', import.meta.url))

export default defineNuxtConfig({
  modules: ['shadcn-nuxt', '@nuxtjs/color-mode'],

  // The generated components import each other through this alias. The alias `@` would
  // point into the app that extends the layer, so the layer has an alias of its own.
  alias: {
    '#ui': appDir,
  },

  // Tokens and Tailwind in one entry file. It also tells Tailwind to scan the layer source.
  css: [`${appDir}/assets/css/ui.css`],

  vite: {
    plugins: [tailwindcss()],
  },

  shadcn: {
    prefix: 'Ui',
    componentDir: `${appDir}/components/ui`,
  },

  // Three choices: light, dark and system. The class `dark` goes on the html element.
  colorMode: {
    classSuffix: '',
    preference: 'system',
    fallback: 'light',
    storageKey: 'ui-color-mode',
  },
})
