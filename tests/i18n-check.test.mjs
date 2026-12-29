// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { copyChecker } from '../scripts/i18n/copy.mjs'

const cli = fileURLToPath(new URL('../scripts/i18n/cli.mjs', import.meta.url))

function workspace(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'ui-i18n-'))
  t.after(() => rmSync(cwd, { force: true, recursive: true }))
  return {
    write(file, text) {
      const path = join(cwd, file)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, typeof text === 'string' ? text : JSON.stringify(text))
    },
    run(...args) {
      return spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' })
    },
  }
}

test('the command passes matching messages and reports structural failures after edits', (t) => {
  const { write, run } = workspace(t)
  write('i18n/locales/en-US.json', {
    greeting: 'Hello {name}',
    count: 'One wish | {count} wishes',
    description: 'Open My Wishes.',
    errors: { unavailable: 'Unavailable' },
  })
  write('i18n/locales/de-DE.json', {
    greeting: 'Hallo {name}',
    count: 'Ein Wunsch | {count} Wünsche',
    description: 'Öffne My Wishes.',
    errors: { unavailable: 'Nicht verfügbar' },
  })
  write(
    'app/index.vue',
    `<template>
    <p>{{ t('greeting') }}</p><p>{{ t('count') }}</p><p>{{ t('description') }}</p>
    <p>{{ label('errors', code) }}</p>
  </template>`,
  )
  write('check.mjs', "export default { families: [{ prefix: 'errors', values: ['unavailable'] }] }")
  const pass = run('check.mjs')
  assert.equal(pass.status, 0, pass.stderr)

  write('i18n/locales/de-DE.json', {
    greeting: 'Hallo {person}',
    count: '{count} Wünsche',
    description: ' ',
    surprise: 'Überraschung',
  })
  write(
    'app/index.vue',
    `<template>
    <p>{{ t('greeting') }}</p><p>{{ t('description') }}</p>
    <p>{{ t('other') }}</p><p>Ein Wunsch</p><p>{{ label('errors', code) }}</p>
  </template>`,
  )
  write('check.mjs', "export default { families: [{ prefix: 'errors', values: ['unknown'] }] }")
  const fail = run('check.mjs')
  assert.equal(fail.status, 1)
  for (const expected of [
    'Empty text: description',
    'Missing key: errors.unavailable',
    'Placeholders differ: greeting',
    'Plural forms differ: count',
    'source locale: surprise',
    'Unused key: count',
    'undefined: other',
    'Value of the contract: no text for unknown',
    'Value of the contract: unavailable is not in the contract',
    'Fixed text in a template: Ein Wunsch',
  ]) {
    assert.ok(fail.stderr.includes(expected), fail.stderr)
  }
})

test('product findings retain the locale path, key, original text and correct name', () => {
  const products = [
    'Windkraft',
    'Alert Board',
    'GitCD',
    'CVE Notifier',
    'Inbox Agent',
    'Calbridge',
    'Cashflut',
    'Solobill',
    'Burnlink',
    'My Wishes',
    'Audio Router',
    'Release Me',
    'Static Server',
  ]
  const check = copyChecker({})
  for (const [locale, sentence] of [
    ['en-US', (name) => `Open ${name} to continue.`],
    ['de-DE', (name) => `Öffne ${name}, um fortzufahren.`],
  ]) {
    const file = `i18n/locales/${locale}.json`
    for (const name of products) {
      assert.deepEqual(check(file, 'intro.text', sentence(name)), [])
      const text = sentence(name.toLowerCase().replaceAll(' ', '-'))
      assert.deepEqual(check(file, 'intro.text', text), [
        {
          kind: 'product-name',
          where: file,
          detail: `intro.text: ${JSON.stringify(text)}. Use ${name}.`,
        },
      ])
    }
  }
})

test('technical references leave adjacent prose and visible link labels checkable', () => {
  const check = copyChecker({})
  const file = 'i18n/locales/de-DE.json'
  const technical =
    '[Anleitung](/calbridge) solobill.example `solobill sync` helm install solobill @solobill/client /opt/calbridge'
  assert.deepEqual(check(file, 'intro', technical), [])
  assert.equal(check(file, 'intro', `${technical}. Öffne calbridge.`).length, 1)
  assert.equal(check(file, 'intro', '[calbridge](https://calbridge.example)').length, 1)
})

test('consumer settings keep exceptions exact and preserve landing and app title rules', () => {
  const file = 'i18n/locales/en-US.json'
  const check = copyChecker({
    products: { 'My Wishes': ['Wishlist'], 'Other App': ['oldapp'] },
    appName: 'My Wishes',
    landing: true,
    exceptions: [{ file, key: 'history', text: 'Formerly Wishlist' }],
  })
  assert.deepEqual(check(file, 'history', 'Formerly Wishlist'), [])
  assert.equal(check(file, 'intro', 'Formerly Wishlist').length, 1)
  assert.equal(check(file, 'history', 'Formerly Wishlist and oldapp').length, 2)
  assert.equal(check(file, 'app.name', 'The My Wishes app').length, 1)
  assert.deepEqual(check(file, 'app.name', 'My Wishes'), [])
  for (const text of ['Clone the repository.', 'Kompiliere den Quellcode.', 'Selber bauen.']) {
    assert.equal(check(file, 'intro', text)[0]?.kind, 'developer-copy')
    assert.deepEqual(copyChecker({})(file, 'intro', text), [])
  }
  assert.deepEqual(check(file, 'intro', 'Install My Wishes.'), [])
  assert.deepEqual(check(file, 'intro', 'Du kannst My Wishes installieren.'), [])
})

test('docs mode compares page lists, front matter, headings, code, pictures and links', (t) => {
  const { write, run } = workspace(t)
  const header = '---\ntitle: GitCD\ndescription: Help\nicon: info\n---\n'
  const code = '\n```sh\ngitcd --help\n```\n'
  write('check.mjs', "export default { docsDir: 'docs' }")
  write('docs/start.md', header + '## Start\n[Help](/help#start)\n![Screen](/en.png)' + code)
  write(
    'docs/de/start.md',
    header + '## Einstieg\n[Hilfe](/help#einstieg)\n![Bild](/de.png)' + code,
  )
  const pass = run('check.mjs')
  assert.equal(pass.status, 0, pass.stderr)

  write('docs/extra.md', header)
  write('docs/de/start.md', header.replace('icon: info\n', '') + 'Öffne gitcd.\n[Hilfe](/support)')
  const fail = run('check.mjs')
  assert.equal(fail.status, 1)
  for (const expected of [
    'extra.md: missing in the translation',
    'front matter lacks icon',
    '1 headings',
    '1 code blocks',
    '1 pictures',
    'internal links differ',
    'docs/de/start.md: line 5: "Öffne gitcd.". Use GitCD.',
  ]) {
    assert.ok(fail.stderr.includes(expected), fail.stderr)
  }
})
