// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { legalTexts } from '../scripts/site/check.mjs'

const cli = fileURLToPath(new URL('../scripts/site/cli.mjs', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })

const mail = '<p><a href="mailto:legal@example.com">legal@example.com</a></p>'
const note = ({ heading, paragraph }) =>
  `<div><section id="consumer-dispute-resolution"><h2> ${heading} </h2><p> ${paragraph} </p></section></div>`
const frame = (language, body) =>
  `<!DOCTYPE html><html lang="${language}"><body><main><h1>Title</h1><p>${legalTexts(language).binding}</p>${body}</main><script>const a = undefined</script></body></html>`
const imprint = (language) =>
  frame(language, `<section>${mail}</section>${note(legalTexts(language))}`)
const privacy = (language) =>
  frame(
    language,
    `<section id="responsible-body">${mail}</section><section id="withdraw-consent"></section><section id="tls"></section>`,
  )

function site(t, languages, changes = {}) {
  const root = mkdtempSync(join(tmpdir(), 'ui-site-'))
  t.after(() => rmSync(root, { force: true, recursive: true }))
  const pages = {}
  for (const language of languages) {
    pages[`${language}/index.html`] = `<html lang="${language}"></html>`
    pages[`${language}/imprint/index.html`] = imprint(language)
    pages[`${language}/privacy/index.html`] = privacy(language)
  }
  for (const [file, html] of Object.entries({ ...pages, ...changes })) {
    if (html === null) continue
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), html)
  }
  return root
}

test('a complete site passes and the output names every language', (t) => {
  const root = site(t, ['de-DE', 'en-US', 'fr'], {
    'cv/index.html': '<html lang="de-DE"></html>',
    '_nuxt/entry.js': '',
  })
  const result = run(root)
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /in de-DE, en-US, fr\./)
})

const german = imprint('de-DE')
for (const [name, file, html, problem] of [
  ['a missing page', 'de-DE/imprint/index.html', null, 'the page is missing'],
  [
    'a missing note',
    'de-DE/imprint/index.html',
    german.replace(note(legalTexts('de-DE')), ''),
    'expected one note on consumer dispute resolution, found 0',
  ],
  [
    'the note in the wrong language',
    'de-DE/imprint/index.html',
    german.replace(note(legalTexts('de-DE')), note(legalTexts('en-US'))),
    'the text of the note is not "Wir sind',
  ],
  [
    'a note away from the contact details',
    'de-DE/imprint/index.html',
    german.replace(`<section>${mail}</section>`, `<section>${mail}</section><section></section>`),
    'the note does not follow the contact details',
  ],
  [
    'the English page in a German folder',
    'de-DE/privacy/index.html',
    privacy('en-US'),
    'the text lacks "Rechtlich verbindlich',
  ],
  [
    'a privacy page without the rights',
    'en-US/privacy/index.html',
    privacy('en-US').replace('withdraw-consent', 'other'),
    'expected one section #withdraw-consent',
  ],
  [
    'the note on the privacy page',
    'en-US/privacy/index.html',
    privacy('en-US').replace('</main>', `${note(legalTexts('en-US'))}</main>`),
    'belongs to the imprint only',
  ],
  [
    'a page that is not prerendered',
    'en-US/imprint/index.html',
    '<html lang="en-US"><body><div id="__nuxt"></div></body></html>',
    'the page is not prerendered',
  ],
]) {
  test(`the command reports ${name} with its file`, (t) => {
    const result = run(site(t, ['de-DE', 'en-US'], { [file]: html }))
    assert.equal(result.status, 1)
    const lines = result.stderr.trim().split('\n')
    assert.ok(
      lines.some((line) => line.startsWith(`${file}: `) && line.includes(problem)),
      result.stderr,
    )
    assert.ok(
      lines.every((line) => line.startsWith(file)),
      result.stderr,
    )
  })
}

test('a directory without a language or without a site does not pass', (t) => {
  for (const root of [site(t, [], { 'index.html': '' }), '/nonexistent/site']) {
    const result = run(root)
    assert.equal(result.status, 1)
    assert.notEqual(result.stderr, '')
  }
})

test('the command explains its arguments', () => {
  assert.equal(run('--help').status, 0)
  for (const args of [[], ['--all'], ['a', 'b']]) assert.equal(run(...args).status, 2)
})
