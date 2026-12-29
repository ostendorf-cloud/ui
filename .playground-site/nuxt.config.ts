// SPDX-License-Identifier: Apache-2.0
// A small prerendered site with the shared parts, for the check `web-csp`. Every value is made up.
// The build writes the placeholders of static-server, and the server writes the values at start.
export default defineNuxtConfig({
  extends: ['..'],
  dir: { public: '../.playground/public' },
  compatibilityDate: '2026-12-17',
  devtools: { enabled: false },
  telemetry: false,

  runtimeConfig: {
    public: {
      repositoryUrl: 'https://__ss_repository_url__.invalid',
      licenseUrl: 'https://__ss_license_url__.invalid',
      releaseNotesUrl: 'https://__ss_release_notes_url__.invalid',
      termsUrl: 'https://__ss_terms_url__.invalid',
      docsUrl: 'https://__ss_docs_url__.invalid',
      imprintUrl: 'https://__ss_imprint_url__.invalid',
      privacyUrl: 'https://__ss_privacy_url__.invalid',
    },
  },

  nitro: {
    prerender: {
      routes: [
        '/account/return',
        '/account/sign-in',
        '/account/destination',
        '/index.html',
        '/imprint/index.html',
        '/privacy/index.html',
        '/de-DE',
        '/en-US',
        '/de-DE/imprint',
        '/en-US/imprint',
        '/de-DE/privacy',
        '/en-US/privacy',
      ],
      failOnError: true,
    },
  },
})
