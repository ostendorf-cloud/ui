// SPDX-License-Identifier: Apache-2.0
import { localeKey } from './locale-key.ts'

// The page at an address without a language, such as / or /imprint. A site returns it from a server
// route that is prerendered to index.html. A script sends the visitor on, and a link for each
// language works without it. Script and style are inline, and static-server allows them by their
// hashes, so a site copies no file.

export interface StartPageOptions {
  /** The languages of the site, in the order of the links. */
  locales: readonly { code: string; name: string }[]
  /** The language when nothing matches. */
  defaultLocale: string
  /** The title and the heading of the page. */
  title: string
  /** The part of the address after the language, for example `/imprint` or `/vtech/`. */
  path?: string
  /** The base path of the site, for example `/__ss_base__`. */
  base?: string
  /** The public address of the site with its path. When set, the page has the alternate links. */
  siteUrl?: string
  /** The address of the icon. */
  icon?: string
}

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => entities[character]!)

// JSON inside a script element: no `<`, so no value can end the element.
const json = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c')

const style =
  ':root{color-scheme:light dark}body{margin:0;font-family:system-ui,sans-serif;background:Canvas;color:CanvasText}main{max-width:32rem;margin:0 auto;padding:3rem 1rem}a{color:LinkText}'

/** The complete HTML of a start page. */
export function startPage(options: StartPageOptions): string {
  const { locales, defaultLocale, title, path = '', icon } = options
  const base = (options.base ?? '').replace(/\/+$/, '')
  const siteUrl = (options.siteUrl ?? '').replace(/\/+$/, '')
  // Every address is complete here. An address that the browser joins from the base path breaks at
  // the root of a host, where static-server writes "/" for a base placeholder that stands alone.
  const address = (code: string) => `${base}/${code}${path}`
  const pages = Object.fromEntries(locales.map(({ code }) => [code, address(code)]))

  // The order of preferredLocale in locale.ts.
  const script = `(function () {
  var pages = ${json(pages)}
  var codes = Object.keys(pages)
  var target = ''
  try {
    target = window.localStorage.getItem(${json(localeKey)}) || ''
  } catch (error) {}
  if (codes.indexOf(target) === -1) {
    target = ''
    var tags = navigator.languages || []
    var lower = function (value) { return String(value).toLowerCase() }
    var primary = function (value) { return lower(value).split('-')[0] }
    for (var i = 0; i < tags.length && !target; i++) {
      target =
        codes.filter(function (code) { return lower(code) === lower(tags[i]) })[0] ||
        codes.filter(function (code) { return primary(code) === primary(tags[i]) })[0] ||
        ''
    }
    target = target || ${json(defaultLocale)}
  }
  location.replace(pages[target] + location.search + location.hash)
})()`

  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
    '<meta name="robots" content="noindex, follow">',
    ...(icon ? [`<link rel="icon" href="${escapeHtml(icon)}">`] : []),
    ...(siteUrl
      ? [...locales.map(({ code }) => code), 'x-default'].map((hreflang) => {
          const code = hreflang === 'x-default' ? defaultLocale : hreflang
          const href = `${siteUrl}/${code}${path}`
          return `<link rel="alternate" hreflang="${escapeHtml(hreflang)}" href="${escapeHtml(href)}">`
        })
      : []),
    `<style>${style}</style>`,
    `<script>${script}</script>`,
  ]
  const links = locales.map(
    ({ code, name }) =>
      `<li><a href="${escapeHtml(address(code))}" lang="${escapeHtml(code)}">${escapeHtml(name)}</a></li>`,
  )

  return `<!doctype html>
<html lang="${escapeHtml(defaultLocale)}">
<head>
${head.join('\n')}
</head>
<body>
<main>
<h1>${escapeHtml(title)}</h1>
<ul>
${links.join('\n')}
</ul>
</main>
</body>
</html>
`
}
