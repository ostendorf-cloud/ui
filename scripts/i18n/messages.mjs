// SPDX-License-Identifier: Apache-2.0
import { parse } from 'vue/compiler-sfc'
/** Flattens a nested message file to dotted keys and their text. */
export function flatten(messages, prefix = '') {
  const result = Object.create(null)
  for (const [name, value] of Object.entries(messages)) {
    const key = prefix ? `${prefix}.${name}` : name
    if (typeof value === 'string') result[key] = value
    else Object.assign(result, flatten(value, key))
  }
  return result
}
/** The named placeholders of a message, sorted: `{count}`, `{time}`. */
export function placeholders(text) {
  return [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? ''))].sort()
}
/** The number of plural forms of a message: forms are separated by `|`. */
export function pluralForms(text) {
  return text.split('|').length
}
/**
 * Every locale needs every key of the source locale and no other key. A text
 * is not empty, and has the same placeholders and the same plural forms as the
 * source.
 */
export function compareLocales(source, others) {
  const findings = []
  for (const locale of [source, ...others]) {
    for (const [key, text] of Object.entries(locale.messages)) {
      if (text.trim() === '') findings.push({ kind: 'empty', where: locale.name, detail: key })
    }
  }
  for (const other of others) {
    for (const [key, sourceText] of Object.entries(source.messages)) {
      const text = other.messages[key]
      if (text === undefined) {
        findings.push({ kind: 'missing', where: other.name, detail: key })
        continue
      }
      const want = placeholders(sourceText).join(', ')
      const have = placeholders(text).join(', ')
      if (want !== have) {
        findings.push({
          kind: 'placeholders',
          where: other.name,
          detail: `${key}: {${have}} instead of {${want}}`,
        })
      }
      if (pluralForms(sourceText) !== pluralForms(text)) {
        findings.push({
          kind: 'plural',
          where: other.name,
          detail: `${key}: ${pluralForms(text)} forms instead of ${pluralForms(sourceText)}`,
        })
      }
    }
    for (const key of Object.keys(other.messages)) {
      if (!(key in source.messages))
        findings.push({ kind: 'unknown', where: other.name, detail: key })
    }
  }
  return findings
}
/**
 * Finds the keys the code refers to. A key counts as used when it appears as a
 * string literal, or when a template literal starts with its prefix, or when
 * the prefix of its family appears as a string literal (`label('task.state', x)`).
 */
export function findUsage(sources, knownKeys, familyPrefixes = []) {
  const literals = new Set()
  const prefixes = new Set()
  for (const source of sources) {
    for (const key of knownKeys) {
      if (
        source.includes(`'${key}'`) ||
        source.includes(`"${key}"`) ||
        source.includes(`\`${key}\``)
      ) {
        literals.add(key)
      }
    }
    for (const match of source.matchAll(/`([A-Za-z0-9_.-]*\.)\$\{/g)) {
      prefixes.add(match[1] ?? '')
    }
    for (const family of familyPrefixes) {
      if (source.includes(`'${family}'`) || source.includes(`"${family}"`))
        prefixes.add(`${family}.`)
    }
  }
  return { literals, prefixes }
}
export function findUnused(keys, usage, file) {
  return keys
    .filter(
      (key) =>
        !usage.literals.has(key) && ![...usage.prefixes].some((prefix) => key.startsWith(prefix)),
    )
    .map((key) => ({ kind: 'unused', where: file, detail: key }))
}
/** The keys a call such as `t('a.b')`, `te('a.b')`, `messageKey('a.b')` or an entry `labelKey: 'a.b'` names. */
export function findCalledKeys(source) {
  const keys = new Set()
  const call = /(?:\$t|(?<![\w$.])(?:t|te|tm|rt|messageKey))\(\s*(['"`])([^'"`$\\\n]+)\1/g
  const entry = /\blabelKey:\s*(['"`])([^'"`$\\\n]+)\1/g
  for (const pattern of [call, entry]) {
    for (const match of source.matchAll(pattern)) keys.add(match[2] ?? '')
  }
  return [...keys]
}
/** A key that the code uses and the source locale does not define. */
export function findUndefinedKeys(file, source, definedKeys) {
  return findCalledKeys(source)
    .filter((key) => !definedKeys.has(key))
    .map((key) => ({ kind: 'undefined-key', where: file, detail: key }))
}
/** Every value of an enum of the contract has a text, and no text is left over. */
export function checkFamilies(keys, families) {
  const findings = []
  for (const family of families) {
    const head = `${family.prefix}.`
    const children = new Set(
      keys
        .filter((key) => key.startsWith(head) && !key.slice(head.length).includes('.'))
        .map((key) => key.slice(head.length)),
    )
    const allowed = new Set([...family.values, ...(family.extra ?? [])])
    for (const value of family.values) {
      if (!children.has(value))
        findings.push({ kind: 'family', where: family.prefix, detail: `no text for ${value}` })
    }
    for (const child of children) {
      if (!allowed.has(child)) {
        findings.push({
          kind: 'family',
          where: family.prefix,
          detail: `${child} is not in the contract`,
        })
      }
    }
  }
  return findings
}
const textAttributes = new Set([
  'aria-label',
  'aria-description',
  'title',
  'placeholder',
  'alt',
  'label',
])
const hasLetter = /\p{L}/u
// A call of t(), te() or label() with a key or a family is not fixed text. Its literal is removed before the search.
const keyCall = /(?:\$t|(?<![\w$.])(?:t|te|label))\(\s*(['"`])(?:(?!\1).)*\1/gs
// A literal that is compared is a value of the program, not a text: `kind === 'approval'`.
const comparison = /(?:[=!]==?\s*(['"`])(?:(?!\1).)*\1|(['"`])(?:(?!\2).)*\2\s*[=!]==?)/gs
const literal = /(['"`])((?:\\.|(?!\1)[^\\])*)\1/gs
/** String literals with letters in an expression, outside the key of a t() call. */
export function fixedLiterals(expression) {
  const rest = expression.replace(keyCall, '').replace(comparison, '')
  return [...rest.matchAll(literal)]
    .map((match) => match[2] ?? '')
    .filter((text) => hasLetter.test(text))
}
/**
 * Finds visible text in a template that is not a message key: a text node, a
 * static or bound attribute that carries text, and a string literal in an
 * interpolation, also in a ternary.
 */
export function findFixedText(file, source) {
  const { descriptor } = parse(source, { filename: file })
  const root = descriptor.template?.ast
  if (!root) return []
  const findings = []
  const add = (line, detail) =>
    findings.push({ kind: 'fixed-text', where: `${file}:${line}`, detail })
  const visit = (node) => {
    const line = node.loc.start.line
    if (node.type === 2 && typeof node.content === 'string') {
      const text = node.content.trim()
      if (hasLetter.test(text)) add(line, text)
    }
    if (node.type === 5 && node.content && typeof node.content !== 'string') {
      for (const text of fixedLiterals(node.content.content ?? '')) add(line, `{{ '${text}' }}`)
    }
    if (node.type === 1) {
      for (const prop of node.props ?? []) {
        if (
          prop.type === 6 &&
          textAttributes.has(prop.name) &&
          prop.value &&
          hasLetter.test(prop.value.content)
        ) {
          add(line, `${prop.name}="${prop.value.content}"`)
        }
        if (
          prop.type === 7 &&
          prop.name === 'bind' &&
          prop.arg?.content &&
          textAttributes.has(prop.arg.content)
        ) {
          for (const text of fixedLiterals(prop.exp?.content ?? ''))
            add(line, `:${prop.arg.content}="'${text}'"`)
        }
      }
    }
    for (const child of node.children ?? []) visit(child)
  }
  visit(root)
  return findings
}
