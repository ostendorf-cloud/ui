// SPDX-License-Identifier: Apache-2.0
// The playground is an app that extends the layer, to look at the components in light and dark.
export default defineNuxtConfig({
  extends: ['..'],
  modules: ['@nuxt/eslint'],
  ssr: false,
  compatibilityDate: '2026-12-17',
  // A link loads the chunk of its page ahead of time. The chart page of unovis writes a style element at
  // run time, which the policy of check:web-csp blocks, so the check would fail on a page it never opens.
  experimental: { defaults: { nuxtLink: { prefetch: false } } },
  devtools: { enabled: false },
  eslint: {
    config: {
      stylistic: false,
    },
  },
})
