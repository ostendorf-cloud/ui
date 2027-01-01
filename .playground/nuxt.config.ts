// SPDX-License-Identifier: Apache-2.0
// The playground is an app that extends the layer, to look at the components in light and dark.
export default defineNuxtConfig({
  extends: ['..'],
  modules: ['@nuxt/eslint'],
  ssr: false,
  // Reloading a demo can abort background requests for every visible navigation link.
  experimental: {
    defaults: { nuxtLink: { prefetchOn: { visibility: false, interaction: true } } },
  },
  compatibilityDate: '2026-12-17',
  devtools: { enabled: false },
  eslint: {
    config: {
      stylistic: false,
    },
  },
})
