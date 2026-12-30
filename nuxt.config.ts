// SPDX-License-Identifier: Apache-2.0
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { colorModeKey } from './app/color-mode'
import { cspReplacements } from './app/csp/plugin'

// The layer is a directory of source files. An app that extends it reads them in place,
// also from node_modules, so every path is built from the location of this file.
const appDir = fileURLToPath(new URL('./app', import.meta.url))

// reka-ui adds style elements with these texts at run time: the hidden scrollbars of the scroll area,
// the select and the combobox, and the drag cursor of the splitter. A content security policy that
// hashes the served document blocks them, unless the document has a style element with the same text.
// The copies in the head match no medium, so they style nothing. The check `web-csp` compares them
// with the installed reka-ui.
const rekaStyles = [
  ' /* Hide scrollbars cross-browser and enable momentum scroll for touch devices */ [data-reka-scroll-area-viewport] { scrollbar-width:none; -ms-overflow-style:none; -webkit-overflow-scrolling:touch; } [data-reka-scroll-area-viewport]::-webkit-scrollbar { display:none; } ',
  ' /* Hide scrollbars cross-browser and enable momentum scroll for touch devices */ [data-reka-select-viewport] { scrollbar-width:none; -ms-overflow-style: none; -webkit-overflow-scrolling: touch; } [data-reka-select-viewport]::-webkit-scrollbar { display: none; } ',
  ' /* Hide scrollbars cross-browser and enable momentum scroll for touch devices */ [data-reka-combobox-viewport] { scrollbar-width:none; -ms-overflow-style: none; -webkit-overflow-scrolling: touch; } [data-reka-combobox-viewport]::-webkit-scrollbar { display: none; } ',
  '*{cursor: ew-resize!important;}',
  '*{cursor: ns-resize!important;}',
  '*{cursor: move!important;}',
  '*{cursor: n-resize!important;}',
  '*{cursor: e-resize!important;}',
  '*{cursor: s-resize!important;}',
  '*{cursor: w-resize!important;}',
  '*{cursor: ne-resize!important;}',
  '*{cursor: nw-resize!important;}',
  '*{cursor: se-resize!important;}',
  '*{cursor: sw-resize!important;}',
]

export default defineNuxtConfig({
  modules: ['shadcn-nuxt', '@nuxtjs/color-mode'],

  // The generated components import each other through this alias. The alias `@` would
  // point into the app that extends the layer, so the layer has an alias of its own.
  alias: {
    '#ui': appDir,
  },

  // Tokens and Tailwind in one entry file. It also tells Tailwind to scan the layer source.
  css: [`${appDir}/assets/css/ui.css`],

  // Sets the stored choice on the html element before the first paint, so the icon of the theme switch is
  // right at once. The script is static, so static-server hashes it for the policy.
  app: {
    head: {
      script: [
        {
          innerHTML: `try{document.documentElement.dataset.themePreference=localStorage.getItem('${colorModeKey}')||'system'}catch(e){document.documentElement.dataset.themePreference='system'}`,
          tagPosition: 'head',
        },
        {
          // Start the Latin fetch before parsing the app, after the body can resolve the CSS cascade.
          innerHTML: `if(document.fonts&&getComputedStyle(document.body).fontFamily.split(',')[0].trim()==='Inter'){document.fonts.load('400 1em Inter','A').catch(()=>{})}`,
          tagPosition: 'bodyOpen',
        },
      ],
      style: rekaStyles.map((innerHTML) => ({ innerHTML, media: 'not all' })),
    },
  },

  // The policy of static-server has no 'unsafe-inline'. The plugin swaps the modules that write styles.
  // `nuxt dev` bundles unovis ahead of time, so the dependency optimizer needs the plugin as well.
  vite: {
    plugins: [tailwindcss(), cspReplacements()],
    optimizeDeps: { rolldownOptions: { plugins: [cspReplacements()] } },
  },

  shadcn: {
    prefix: 'Ui',
    componentDir: `${appDir}/components/ui`,
  },

  // Three choices: light, dark and system. The class `dark` goes on the html element. Without
  // `persistOnLoad: false` the module stores `system` on the first visit, before any choice.
  colorMode: {
    classSuffix: '',
    preference: 'system',
    fallback: 'light',
    storageKey: colorModeKey,
    persistOnLoad: false,
  },
})
