// SPDX-License-Identifier: Apache-2.0
// The words of the site. A real site takes them from its message files.
export const siteLocales = [
  { code: 'de-DE', name: 'Deutsch' },
  { code: 'en-US', name: 'English' },
]

const words = {
  'de-DE': {
    home: 'Beispiel',
    picture: 'Links in der Fußzeile',
    enlarge: 'Fußzeile vergrößern',
    closePicture: 'Bild schließen',
    terms: 'Nutzungsbedingungen',
    line: 'Rechnungen schreiben',
    start: 'Start',
    pages: 'Seiten',
    language: 'Sprache',
    theme: 'Darstellung',
    light: 'Hell',
    dark: 'Dunkel',
    system: 'System',
    repository: 'Quellcode',
    docs: 'Dokumentation',
    imprint: 'Impressum',
    privacy: 'Datenschutz',
    links: 'Projekt',
    legal: 'Rechtliches',
    missing: 'Diese Installation hat keine Angaben zum Betreiber.',
    files: 'Belege und Logos',
  },
  'en-US': {
    home: 'Example',
    picture: 'Footer links',
    enlarge: 'Enlarge footer',
    closePicture: 'Close picture',
    terms: 'Terms',
    line: 'Write invoices',
    start: 'Start',
    pages: 'Pages',
    language: 'Language',
    theme: 'Theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
    repository: 'Source code',
    docs: 'Documentation',
    imprint: 'Imprint',
    privacy: 'Privacy',
    links: 'Project',
    legal: 'Legal',
    missing: 'This installation names no operator.',
    files: 'receipts and logos',
  },
}

/** The language of the address, the words in it and a way to build an address in another one. */
export function useSite() {
  const route = useRoute()
  const locale = computed(() => (route.params.locale === 'en-US' ? 'en-US' : 'de-DE'))
  const t = computed(() => words[locale.value])
  const pathIn = (code: string) => route.path.replace(/^\/[^/]+/, `/${code}`)
  return { locale, t, pathIn }
}
