// SPDX-License-Identifier: Apache-2.0

// Replacement for styles/css.js of @unovis/ts 1.8.1 (Apache-2.0), swapped in by plugin.ts. The original
// writes a style element, which `style-src 'self'` blocks. This one puts the same rules into a
// constructed style sheet. Exports, class names, labels and prefixes are those of the original.
import { DECLARATION, compile, middleware, serialize, stringify, type Element } from 'stylis'

type CSSValue = string | number | boolean | null | undefined
type CSSObject = { [key: string]: CSSValue | CSSObject | CSSObject[] }
type CSSInterpolation = CSSValue | CSSObject | CSSInterpolation[]
type CSSStyles = TemplateStringsArray | CSSObject | string

const CLASS_NAME_PREFIX = 'unovis'
const LABEL_PATTERN = /(?:^|[\s;{])label:\s*([^\s;{]+)\s*(?:;|$)/g
const WEBKIT_PREFIXED_PROPERTIES = ['user-select', 'backdrop-filter', 'mask']

const insertedClassNames = new Set<string>()
const insertedGlobalStyles = new Set<string>()
let sheet: CSSStyleSheet | undefined

function removeLabel(element: Element): void {
  if (element.type === DECLARATION && element.props === 'label') {
    element.return = element.value = ''
  }
}

function addWebkitPrefix(element: Element): void {
  if (
    element.type === DECLARATION &&
    WEBKIT_PREFIXED_PROPERTIES.includes(element.props as string)
  ) {
    element.return = `-webkit-${element.value}${element.value}`
  }
}

const stringifyRules = middleware([removeLabel, addWebkitPrefix, stringify])

function hash(text: string): string {
  let h = 5381
  for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i)
  return (h >>> 0).toString(36)
}

function isObject(value: unknown): value is CSSObject {
  return Object.prototype.toString.call(value) === '[object Object]'
}

function interpolate(value: CSSInterpolation): string {
  if (Array.isArray(value)) return value.map((item) => `${interpolate(item)};`).join('')
  if (isObject(value)) {
    return Object.entries(value)
      .map(([key, v]) => {
        if (Array.isArray(v) || isObject(v)) return `${key}{${interpolate(v)}}`
        const text = interpolate(v)
        return text ? `${key}:${text};` : ''
      })
      .join('')
  }
  return typeof value === 'string' || typeof value === 'number' ? `${value}` : ''
}

function toCssText(styles: CSSStyles, values: CSSInterpolation[]): string {
  if (typeof styles === 'string') return styles
  if (isObject(styles)) return interpolate(styles)
  return styles
    .map((text, i) => `${text}${i < values.length ? interpolate(values[i]) : ''}`)
    .join('')
}

function insertRules(cssText: string): void {
  if (typeof document === 'undefined') return
  if (!sheet) {
    sheet = new CSSStyleSheet()
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  }
  for (const element of compile(cssText)) {
    const rule = serialize([element], stringifyRules)
    if (!rule) continue
    try {
      sheet.insertRule(rule, sheet.cssRules.length)
    } catch {
      // As in the original: a rule the browser does not know, such as a foreign pseudo-element, is left out.
    }
  }
}

export function css(styles: CSSStyles, ...values: CSSInterpolation[]): string {
  const cssText = toCssText(styles, values)
  let labels = ''
  cssText.replace(LABEL_PATTERN, (match, label: string) => {
    labels += `-${label}`
    return match
  })
  const className = `${CLASS_NAME_PREFIX}-${hash(cssText)}${labels}`
  if (!insertedClassNames.has(className)) {
    insertedClassNames.add(className)
    insertRules(`.${className}{${cssText}}`)
  }
  return className
}

export function injectGlobal(styles: CSSStyles, ...values: CSSInterpolation[]): void {
  const cssText = toCssText(styles, values)
  const key = hash(cssText)
  if (!insertedGlobalStyles.has(key)) {
    insertedGlobalStyles.add(key)
    insertRules(cssText)
  }
}
