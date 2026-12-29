// SPDX-License-Identifier: Apache-2.0
// The checks of docs-i18n as pure functions: both languages have the same pages, every page has
// its front matter, and a translation keeps the structure of its source.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { maskHtmlCode } from './copy.mjs'
/** The front matter every page has. */
export const pageFields = ['title', 'description', 'icon']
/** The front matter of the file of a folder. */
export const folderFields = ['title', 'icon']
/** Lists every page and folder file below a directory, as paths with `/`. */
export function listFiles(root, skip = () => false) {
  const out = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      const rel = relative(root, full).split(sep).join('/')
      if (skip(rel)) continue
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.md') || entry.name === '.navigation.yml') out.push(rel)
    }
  }
  walk(root)
  return out.sort()
}
/** Reads the top level `key: value` pairs of the front matter. The pages use nothing else. */
export function parseFrontMatter(text) {
  const match = /^---\n([\s\S]*?)\n---(\n|$)/.exec(text)
  return match ? parsePairs(match[1]) : null
}
/** Reads the pairs of a `.navigation.yml`, which has no delimiters. */
export function parsePairs(text) {
  const pairs = {}
  for (const line of text.split('\n')) {
    const found = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line)
    if (found) pairs[found[1]] = found[2].replace(/^(['"])(.*)\1$/, '$2').trim()
  }
  return pairs
}
/** The front matter of one file is complete when every field has a value. */
export function checkFrontMatter(file, text) {
  const isFolder = file.endsWith('.navigation.yml')
  const pairs = isFolder ? parsePairs(text) : parseFrontMatter(text)
  if (!pairs) return [`${file}: no front matter`]
  const fields = isFolder ? folderFields : pageFields
  return fields
    .filter((field) => !pairs[field])
    .map((field) => `${file}: front matter lacks ${field}`)
}
const pictures = /!\[[^\]]*\]\([^)]*\)/g
/** The internal links of a page without their fragments, sorted. A picture is no link: each language has its own. */
export function internalLinks(text) {
  const links = [...text.replace(pictures, '').matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) =>
    m[1].replace(/#.*$/, ''),
  )
  return links.sort()
}
/** What a translation has to keep: the headings, the code blocks, the pictures and the links. */
export function structure(text) {
  let fences = 0
  let headings = 0
  let pictureCount = 0
  let inFence = false
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence
      if (inFence) fences++
    } else if (!inFence && /^#{2,6}\s/.test(line)) {
      headings++
    }
    if (!inFence) pictureCount += line.match(pictures)?.length ?? 0
  }
  return { headings, fences, pictures: pictureCount, links: internalLinks(text) }
}
/** Compares the file lists of the source language and of the translation. */
export function comparePages(source, translation) {
  const problems = []
  const have = new Set(translation)
  const want = new Set(source)
  for (const file of source)
    if (!have.has(file)) problems.push(`${file}: missing in the translation`)
  for (const file of translation)
    if (!want.has(file)) problems.push(`${file}: in the translation but not in the source`)
  return problems
}
/** Compares the structure of one page and its translation. */
export function compareStructure(file, source, translation) {
  const a = structure(source)
  const b = structure(translation)
  const problems = []
  if (a.headings !== b.headings)
    problems.push(`${file}: ${a.headings} headings in the source, ${b.headings} in the translation`)
  if (a.fences !== b.fences)
    problems.push(`${file}: ${a.fences} code blocks in the source, ${b.fences} in the translation`)
  if (a.pictures !== b.pictures)
    problems.push(`${file}: ${a.pictures} pictures in the source, ${b.pictures} in the translation`)
  if (a.links.join('\n') !== b.links.join('\n'))
    problems.push(`${file}: the internal links differ from the source`)
  return problems
}
function readPage(root, file, problems, checkCopy) {
  const full = join(root, file)
  const text = readFileSync(full, 'utf8').replace(/\r\n/g, '\n')
  problems.push(...checkFrontMatter(file, text))
  const report = (key, value, scanText) => {
    for (const { where, detail } of checkCopy(relative('.', full), key, value, false, scanText)) {
      problems.push(`${where}: ${detail}`)
    }
  }

  const markdown = file.endsWith('.md')
  const frontMatter = markdown ? parseFrontMatter(text) : parsePairs(text)
  for (const key of ['title', 'description']) {
    if (frontMatter?.[key]) report(key, frontMatter[key])
  }
  if (markdown) {
    const header = /^---\n[\s\S]*?\n---(?:\n|$)/.exec(text)?.[0] ?? ''
    const firstLine = header.split('\n').length
    const lines = text.slice(header.length).split('\n')
    let fence
    const unfenced = lines.map((line) => {
      const marker = /^\s*(`{3,}|~{3,})(.*)$/.exec(line)
      if (!fence && marker) fence = marker[1]
      else if (fence && marker && marker[1].startsWith(fence) && !marker[2].trim())
        fence = undefined
      else if (!fence) return line
      return ''
    })
    const copyLines = maskHtmlCode(unfenced.join('\n')).split('\n')
    for (const [index, copy] of copyLines.entries()) {
      if (copy.trim()) report(`line ${firstLine + index}`, lines[index], copy)
    }
  }
  return text
}

/** Runs every check on a docs folder whose translation lives in `de`. */
export function checkDocs(docsDir, translationDir = 'de', checkCopy = () => []) {
  const source = listFiles(
    docsDir,
    (rel) => rel === translationDir || rel.startsWith(`${translationDir}/`),
  )
  const translationRoot = join(docsDir, translationDir)
  const translation = listFiles(translationRoot)
  const problems = comparePages(source, translation)
  if (!source.length) problems.push(`${docsDir}: no documentation files to check`)
  if (!translation.length) problems.push(`${translationRoot}: no documentation files to check`)
  const translated = new Map(
    translation.map((file) => [
      file,
      readPage(docsDir, `${translationDir}/${file}`, problems, checkCopy),
    ]),
  )
  for (const file of source) {
    const text = readPage(docsDir, file, problems, checkCopy)
    if (file.endsWith('.md') && translated.has(file)) {
      problems.push(...compareStructure(file, text, translated.get(file)))
    }
  }
  return problems
}
