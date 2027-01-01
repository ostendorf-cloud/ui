// SPDX-License-Identifier: Apache-2.0
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'node-html-parser'

// The texts are repeated here on purpose: a check that reads them from the components would accept
// any change. German is the binding version, every other language shows the English text.
const german = {
  binding: 'Rechtlich verbindlich ist die deutsche Fassung.',
  heading: 'Verbraucherstreitbeilegung/Universalschlichtungsstelle',
  paragraph:
    'Wir sind weder verpflichtet noch bereit, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.',
}
const english = {
  binding:
    'This English text is a convenience translation. The German version is the legally binding one.',
  heading: 'Consumer dispute resolution',
  paragraph:
    'We are neither obliged nor willing to take part in dispute resolution proceedings before a consumer arbitration board.',
}

/** The text that the legal pages of a language must hold. */
export function legalTexts(language) {
  return language.startsWith('de') ? german : english
}

const noticeSelector = '#consumer-dispute-resolution'
const mailSelector = 'a[href^="mailto:"]'
const text = (element) => element?.text.replace(/\s+/g, ' ').trim() ?? ''

/**
 * The language folders of a built site. A folder such as `de-DE` always counts, so a missing page in
 * it is found. A short name such as `cv` can be an ordinary page, so the page has to confirm it.
 */
export function siteLanguages(root) {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => {
      if (/^[a-z]{2,3}-[A-Z]{2}$/.test(name)) return true
      const index = join(root, name, 'index.html')
      if (!/^[a-z]{2}$/.test(name) || !existsSync(index)) return false
      const lang = parse(readFileSync(index, 'utf8')).querySelector('html')?.getAttribute('lang')
      return lang?.split('-')[0] === name
    })
    .sort()
}

function checkNotice(main, texts) {
  const notices = main.querySelectorAll(noticeSelector)
  if (notices.length !== 1)
    return [`expected one note on consumer dispute resolution, found ${notices.length}`]
  const [notice] = notices
  const problems = []
  if (text(notice.querySelector('h2')) !== texts.heading)
    problems.push(`the heading of the note is not "${texts.heading}"`)
  const paragraphs = notice.querySelectorAll('p').map(text)
  if (paragraphs.length !== 1 || paragraphs[0] !== texts.paragraph)
    problems.push(`the text of the note is not "${texts.paragraph}"`)
  if (notice.querySelector('a')) problems.push('the note holds a link')
  if (!notice.parentNode.previousElementSibling?.querySelector(mailSelector))
    problems.push('the note does not follow the contact details')
  return problems
}

function checkPrivacy(main) {
  const problems = ['responsible-body', 'withdraw-consent', 'tls']
    .filter((id) => main.querySelectorAll(`#${id}`).length !== 1)
    .map((id) => `expected one section #${id}`)
  const controller = main.querySelector('#responsible-body')
  if (controller && !controller.querySelector(mailSelector))
    problems.push('the section #responsible-body has no email address')
  if (main.querySelector(noticeSelector))
    problems.push('the note on consumer dispute resolution belongs to the imprint only')
  return problems
}

/** The problems of one legal page, given as its HTML. */
export function checkLegalPage(html, kind, language) {
  const main = parse(html).querySelector('main')
  if (!main) return ['no <main> in the HTML, the page is not prerendered']
  const texts = legalTexts(language)
  const problems = []
  if (!text(main.querySelector('h1'))) problems.push('no heading of level 1')
  const broken = text(main).match(/undefined|\bnull\b|\[object Object\]/)
  if (broken) problems.push(`the text holds "${broken[0]}"`)
  if (!text(main).includes(texts.binding)) problems.push(`the text lacks "${texts.binding}"`)
  return [...problems, ...(kind === 'imprint' ? checkNotice(main, texts) : checkPrivacy(main))]
}

/** Checks the imprint and the privacy page in every language of the built site in `root`. */
export function checkSite(root) {
  const languages = siteLanguages(root)
  if (!languages.length) throw new Error(`${root}: no language folder such as en-US`)
  const problems = []
  for (const language of languages) {
    for (const kind of ['imprint', 'privacy']) {
      const page = `${language}/${kind}/index.html`
      const file = join(root, page)
      const found = existsSync(file)
        ? checkLegalPage(readFileSync(file, 'utf8'), kind, language)
        : ['the page is missing']
      problems.push(...found.map((problem) => `${page}: ${problem}`))
    }
  }
  return { languages, problems }
}
