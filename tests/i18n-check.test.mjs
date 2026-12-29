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
    mkdir(dir) {
      mkdirSync(join(cwd, dir), { recursive: true })
    },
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

const english = {
  greeting: 'Hello {name}',
  count: 'One wish | {count} wishes',
  description: 'Open My Wishes.',
  errors: { unavailable: 'Unavailable' },
}
const german = {
  greeting: 'Hallo {name}',
  count: 'Ein Wunsch | {count} Wünsche',
  description: 'Öffne My Wishes.',
  errors: { unavailable: 'Nicht verfügbar' },
}
const sourceFile = 'i18n/locales/en-US.json'
const translationFile = 'i18n/locales/de-DE.json'

for (const [locale, file, messages, greeting, count, extra, fixed] of [
  ['English', sourceFile, english, 'Hello {person}', '{count} wishes', 'Surprise', 'One wish'],
  [
    'German',
    translationFile,
    german,
    'Hallo {person}',
    '{count} Wünsche',
    'Überraschung',
    'Ein Wunsch',
  ],
]) {
  test(`the command passes translated templates and reports ${locale} message and template failures`, (t) => {
    const { write, run } = workspace(t)
    write(sourceFile, english)
    write(translationFile, german)
    write(
      'app/index.vue',
      `<template>
    <p>{{ t('greeting') }}</p>
    <p>{{ t('count') }}</p>
    <p :title="t('description')">{{ label('errors', code) }}</p>
    <input :placeholder="ready ? t('description') : t('greeting')" />
    <p>{{ ready ? t('description') : t('greeting') }}</p>
  </template>`,
    )
    write(
      'check.mjs',
      "export default { families: [{ prefix: 'errors', values: ['unavailable'] }] }",
    )
    const pass = run('check.mjs')
    assert.equal(pass.status, 0, pass.stderr)

    write(file, { greeting, count, description: ' ', surprise: extra })
    write(
      'app/index.vue',
      `<template>
    <p>{{ t('greeting') }}</p>
    <p>{{ t('other') }}</p>
    <p title="${messages.description}">${fixed}</p>
    <input :placeholder="ready ? '${fixed}' : t('greeting')" />
    <p>{{ ready ? '${fixed}' : t('description') }}</p>
    <p>{{ label('errors', code) }}</p>
  </template>`,
    )
    write('check.mjs', "export default { families: [{ prefix: 'errors', values: ['unknown'] }] }")
    const fail = run('check.mjs')
    assert.equal(fail.status, 1)
    const sourceChanged = file === sourceFile
    assert.deepEqual(
      fail.stderr.trim().split('\n').sort(),
      [
        `${file}: Empty text: description`,
        `${translationFile}: Missing key: ${sourceChanged ? 'surprise' : 'errors.unavailable'}`,
        `${translationFile}: Key absent from the source locale: ${sourceChanged ? 'errors.unavailable' : 'surprise'}`,
        `${translationFile}: Placeholders differ: greeting: ${sourceChanged ? '{name} instead of {person}' : '{person} instead of {name}'}`,
        `${translationFile}: Plural forms differ: count: ${sourceChanged ? '2 forms instead of 1' : '1 forms instead of 2'}`,
        `${sourceFile}: Unused key: count`,
        ...(sourceChanged
          ? [`${sourceFile}: Unused key: surprise`]
          : ['errors: Value of the contract: unavailable is not in the contract']),
        'errors: Value of the contract: no text for unknown',
        'app/index.vue: Key used in code is undefined: other',
        `app/index.vue:4: Fixed text in a template: title="${messages.description}"`,
        `app/index.vue:4: Fixed text in a template: ${fixed}`,
        `app/index.vue:5: Fixed text in a template: :placeholder="'${fixed}'"`,
        `app/index.vue:6: Fixed text in a template: {{ '${fixed}' }}`,
      ].sort(),
    )
  })
}

test('the command rejects an empty source locale or an empty app directory', (t) => {
  const { mkdir, write, run } = workspace(t)
  mkdir('app')
  write(sourceFile, {})
  const emptyLocale = run()
  assert.equal(emptyLocale.status, 1)
  assert.equal(emptyLocale.stderr.trim(), `${sourceFile}: no messages to check`)

  write(sourceFile, english)
  const emptyApp = run()
  assert.equal(emptyApp.status, 1)
  assert.equal(emptyApp.stderr.trim(), 'app: no Vue or TypeScript files to check')
})

test('the command rejects empty source and translated docs directories', (t) => {
  const { mkdir, write, run } = workspace(t)
  mkdir('docs/de')
  write('check.mjs', "export default { docsDir: 'docs' }")
  const fail = run('check.mjs')
  assert.equal(fail.status, 1)
  assert.deepEqual(fail.stderr.trim().split('\n'), [
    'docs: no documentation files to check',
    'docs/de: no documentation files to check',
  ])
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

test('HTML code and URL queries leave adjacent Markdown prose checkable', () => {
  const check = copyChecker({})
  const file = 'docs/start.md'
  const key = 'line 6'
  for (const reference of [
    '<code>solobill sync</code>',
    '<CODE class="command"><span>solobill</span> sync</CODE>',
    '/calbridge?app=solobill',
    'calbridge.example?app=solobill',
    '/calbridge#solobill',
  ]) {
    assert.deepEqual(check(file, key, reference, false), [])
    const text = `${reference} Open calbridge.`
    assert.deepEqual(check(file, key, text, false), [
      {
        kind: 'product-name',
        where: file,
        detail: `${key}: ${JSON.stringify(text)}. Use Calbridge.`,
      },
    ])
  }
})

test('docs mode masks multiline HTML code and root URLs', async (t) => {
  const header = '---\ntitle: GitCD\ndescription: Help\nicon: info\n---\n'
  for (const reference of [
    '<pre><code>\nsolobill sync\n</code></pre>',
    '/?app=solobill',
    '/#solobill',
  ]) {
    await t.test(reference, (t) => {
      const { write, run } = workspace(t)
      const source = `${header}${reference}\n`
      write('check.mjs', "export default { docsDir: 'docs' }")
      write('docs/start.md', source)
      write('docs/de/start.md', source.replace('Help', 'Hilfe'))
      const pass = run('check.mjs')
      assert.equal(pass.status, 0, pass.stderr)

      write('docs/start.md', source + 'Open calbridge.\n')
      const failure = run('check.mjs')
      const line = source.split('\n').length
      assert.equal(failure.status, 1)
      assert.equal(
        failure.stderr.trim(),
        `docs/start.md: line ${line}: "Open calbridge.". Use Calbridge.`,
      )
    })
  }
  await t.test('literal code tags leave surrounding prose checkable', (t) => {
    const { write, run } = workspace(t)
    const opening = 'Use `<code>`.\n'
    const closing = 'Close with `</code>`.\n'
    write('check.mjs', "export default { docsDir: 'docs' }")
    write('docs/de/start.md', header.replace('Help', 'Hilfe'))
    write('docs/start.md', header + opening + 'Open calbridge.\n' + closing)
    const failure = run('check.mjs')
    assert.equal(failure.status, 1)
    assert.equal(failure.stderr.trim(), 'docs/start.md: line 7: "Open calbridge.". Use Calbridge.')
  })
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
  for (const [locale, text] of [
    [sourceFile, 'Clone the repository.'],
    [sourceFile, 'Clone the project.'],
    [translationFile, 'Klone das Projekt.'],
    [translationFile, 'Kompiliere den Quellcode.'],
    [translationFile, 'Selber bauen.'],
  ]) {
    assert.deepEqual(check(locale, 'intro', text), [
      { kind: 'developer-copy', where: locale, detail: `intro: ${JSON.stringify(text)}` },
    ])
    assert.deepEqual(copyChecker({})(locale, 'intro', text), [])
  }
  assert.deepEqual(check(file, 'intro', 'Install My Wishes.'), [])
  assert.deepEqual(check(file, 'intro', 'Du kannst My Wishes installieren.'), [])
})

test('docs mode compares page lists, front matter, headings, code, pictures and links', (t) => {
  const { write, run } = workspace(t)
  const header = '---\ntitle: GitCD\ndescription: Help\nicon: info\n---\n'
  const germanHeader = header.replace('Help', 'Hilfe')
  const code = '\n```sh\ngitcd --help\n```\n'
  const source = header + '## Start\n[Help](/help#start)\n![Screen](/en.png)' + code
  const translation = germanHeader + '## Einstieg\n[Hilfe](/help#einstieg)\n![Bild](/de.png)' + code
  write('check.mjs', "export default { docsDir: 'docs' }")
  write('docs/start.md', source)
  write('docs/de/start.md', translation)
  const pass = run('check.mjs')
  assert.equal(pass.status, 0, pass.stderr)

  write('docs/extra.md', header)
  write(
    'docs/de/start.md',
    germanHeader.replace('icon: info\n', '') + 'Öffne gitcd.\n[Hilfe](/support)',
  )
  const germanFailure = run('check.mjs')
  assert.equal(germanFailure.status, 1)
  assert.deepEqual(germanFailure.stderr.trim().split('\n'), [
    'extra.md: missing in the translation',
    'de/start.md: front matter lacks icon',
    'docs/de/start.md: line 5: "Öffne gitcd.". Use GitCD.',
    'start.md: 1 headings in the source, 0 in the translation',
    'start.md: 1 code blocks in the source, 0 in the translation',
    'start.md: 1 pictures in the source, 0 in the translation',
    'start.md: the internal links differ from the source',
  ])

  write('docs/de/extra.md', germanHeader)
  write('docs/de/start.md', translation)
  write('docs/start.md', header.replace('icon: info\n', '') + 'Open gitcd.\n[Help](/support)')
  const englishFailure = run('check.mjs')
  assert.equal(englishFailure.status, 1)
  assert.deepEqual(englishFailure.stderr.trim().split('\n'), [
    'start.md: front matter lacks icon',
    'docs/start.md: line 5: "Open gitcd.". Use GitCD.',
    'start.md: 0 headings in the source, 1 in the translation',
    'start.md: 0 code blocks in the source, 1 in the translation',
    'start.md: 0 pictures in the source, 1 in the translation',
    'start.md: the internal links differ from the source',
  ])
})
