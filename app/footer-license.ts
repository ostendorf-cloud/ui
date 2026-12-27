// SPDX-License-Identifier: Apache-2.0

export const footerLicenses = {
  'Apache-2.0': {
    de: { prefix: 'Open Source unter der ', name: 'Apache License 2.0' },
    en: { prefix: 'Open source under the ', name: 'Apache License 2.0' },
  },
  'Elastic-2.0': {
    de: { prefix: 'Quellcode einsehbar unter der ', name: 'Elastic License 2.0' },
    en: { prefix: 'Source available under the ', name: 'Elastic License 2.0' },
  },
  reserved: {
    de: { prefix: 'Alle Rechte vorbehalten', name: '' },
    en: { prefix: 'All rights reserved', name: '' },
  },
} as const

export type FooterLicense = keyof typeof footerLicenses
export type FooterLocale = keyof (typeof footerLicenses)[FooterLicense]

export const footerCopyright = (year: number) => `© ${year} Simon Ostendorf`
