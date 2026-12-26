// SPDX-License-Identifier: Apache-2.0
import { startPage } from '#ui/start-page'

// Written once at build time: the prerender renders this route into a file.
export default defineEventHandler((event) => {
  setHeader(event, 'Content-Type', 'text/html; charset=utf-8')
  const base = useRuntimeConfig(event).app.baseURL.replace(/\/+$/, '')
  return startPage({
    locales: [
      { code: 'de-DE', name: 'Deutsch' },
      { code: 'en-US', name: 'English' },
    ],
    defaultLocale: 'de-DE',
    title: 'Datenschutz / Privacy',
    path: '/privacy',
    base,
    siteUrl: `https://__ss_origin__.invalid${base}`,
  })
})
