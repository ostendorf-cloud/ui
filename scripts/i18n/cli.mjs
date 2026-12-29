#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0

import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { copyChecker } from './copy.mjs'
import { checkDocs } from './docs.mjs'
import {
  checkFamilies,
  compareLocales,
  findFixedText,
  findUndefinedKeys,
  findUnused,
  findUsage,
  flatten,
} from './messages.mjs'

const usage = 'Usage: ui-i18n-check [config.mjs]'
const titles = {
  missing: 'Missing key',
  unknown: 'Key absent from the source locale',
  empty: 'Empty text',
  placeholders: 'Placeholders differ',
  plural: 'Plural forms differ',
  unused: 'Unused key',
  'undefined-key': 'Key used in code is undefined',
  family: 'Value of the contract',
  'fixed-text': 'Fixed text in a template',
  'product-name': 'Product name',
  'developer-copy': 'Developer instructions on landing page',
}

function files(dir, suffix, recursive = false) {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const file = join(dir, entry.name)
      if (recursive && entry.isDirectory()) return files(file, suffix, true)
      return entry.isFile() && suffix.test(entry.name) ? [file] : []
    })
    .sort()
}

function checkMessages(config, checkCopy) {
  const {
    localeDir = 'i18n/locales',
    codeDir = 'app',
    sourceLocale = 'en-US',
    families = [],
  } = config
  const locales = files(localeDir, /\.json$/).map((file) => {
    try {
      return { name: file, messages: flatten(JSON.parse(readFileSync(file, 'utf8'))) }
    } catch (error) {
      throw new Error(`${file}: ${error.message}`, { cause: error })
    }
  })
  const source = locales.find((locale) => locale.name === join(localeDir, `${sourceLocale}.json`))
  if (!source) throw new Error(`${localeDir}: missing ${sourceLocale}.json`)

  const keys = Object.keys(source.messages)
  if (!keys.length) throw new Error(`${source.name}: no messages to check`)
  const definedKeys = new Set(keys)
  const sources = files(codeDir, /\.(vue|ts)$/, true).map((file) => ({
    file,
    text: readFileSync(file, 'utf8'),
  }))
  if (!sources.length) throw new Error(`${codeDir}: no Vue or TypeScript files to check`)
  const usage = findUsage(
    sources.map(({ text }) => text),
    keys,
    families.map(({ prefix }) => prefix),
  )
  return [
    ...compareLocales(
      source,
      locales.filter((locale) => locale !== source),
    ),
    ...findUnused(keys, usage, source.name),
    ...checkFamilies(keys, families),
    ...locales.flatMap(({ name, messages }) =>
      Object.entries(messages).flatMap(([key, text]) => checkCopy(relative('.', name), key, text)),
    ),
    ...sources.flatMap(({ file, text }) => [
      ...findUndefinedKeys(file, text, definedKeys),
      ...(file.endsWith('.vue') ? findFixedText(file, text) : []),
    ]),
  ].map(({ kind, where, detail }) => `${where}: ${titles[kind]}: ${detail}`)
}

async function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage)
    return 0
  }
  if (args.length > 1 || args[0]?.startsWith('-')) {
    console.error(usage)
    return 2
  }
  try {
    const config = args.length ? (await import(pathToFileURL(resolve(args[0])).href)).default : {}
    const checkCopy = copyChecker(config)
    const problems = config.docsDir
      ? checkDocs(config.docsDir, config.translationDir, checkCopy)
      : checkMessages(config, checkCopy)
    for (const problem of problems) console.error(problem)
    if (problems.length) return 1
    console.log('i18n checks passed.')
    return 0
  } catch (error) {
    console.error(error.message)
    return 1
  }
}

process.exitCode = await main(process.argv.slice(2))
