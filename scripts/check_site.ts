// SPDX-License-Identifier: Apache-2.0

// Starts the real static-server on the built .playground-site and drives the shared parts of a site in
// Chromium: header, footer, start page, imprint and privacy page. Each case is a deployment with other
// settings. It fails on a console error, a policy violation, a page error or a failed request, and so
// on a hydration mismatch: static-server removes elements, and Vue has to expect exactly that.
//
// Usage: node scripts/check_site.ts [directory]
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import type { AddressInfo } from 'node:net'
import { resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium, type Browser, type BrowserContextOptions, type Page } from '@playwright/test'
import { localeKey } from '../app/locale.ts'

const root = resolve(process.argv[2] ?? '.playground-site/.output/public')
const manifest = resolve('.playground-site/static-server.yaml')

const links = {
  repository_url: 'https://example.com/repository',
  docs_url: 'https://example.com/docs',
  imprint_url: 'https://example.com/imprint',
  privacy_url: 'https://example.com/privacy',
}
const required = {
  operator_name: 'Erika Beispiel',
  operator_street: 'Beispielweg 1',
  operator_postal_code: '12345',
  operator_city: 'Beispielstadt',
  operator_email: 'erika@example.com',
}
const optional = {
  operator_country: 'Germany',
  operator_phone: '+49 30 000000',
  operator_representative: 'Max Beispiel',
  operator_register: 'HRB 0000 Beispielstadt',
  operator_vat_id: 'DE000000000',
  operator_content_responsible: 'Mia Beispiel',
  operator_data_protection: 'Datenschutzteam',
}
const { operator_email: _email, ...withoutEmail } = required

// The labels of the optional lines. None may show without its value.
const optionalLabels = [
  'Vertreten durch:',
  'Telefon:',
  'Registereintrag',
  'Umsatzsteuer',
  'Inhaltlich verantwortlich:',
  'Kontakt für Datenschutzfragen:',
  'Represented by:',
  'Phone:',
  'Register entry',
  'VAT',
  'Content responsible:',
  'Data protection contact:',
]

interface Case {
  name: string
  variables: Record<string, string>
  /** The path of the public address. */
  base: string
  footer: string[]
  /** Whether the operator is complete, so the legal pages have their text. */
  complete: boolean
  hosting: '' | 'own' | 'rented'
  cloudflare: boolean
  hetznerMail: boolean
  /** The numbers of days that the block on the copies shows. */
  copies: { database?: string; backup?: string; lock?: string }
}

const cases: Case[] = [
  {
    name: 'nothing set',
    variables: {},
    base: '',
    footer: [],
    complete: false,
    hosting: '',
    cloudflare: false,
    hetznerMail: false,
    copies: {},
  },
  {
    name: 'everything set, below /app',
    variables: {
      ...links,
      release_notes_url: 'https://example.com/notes',
      license_url: 'https://example.com/license',
      terms_url: 'https://example.com/terms',
      ...required,
      ...optional,
      model_provider_name: 'Example Models',
      model_provider_country_de_de: 'Schweiz',
      model_provider_country_en_us: 'Switzerland',
      privacy_self_hosting: 'true',
      privacy_cloudflare: 'true',
      privacy_hetzner_mail: 'false', // Any non-empty string turns the setting on.
      privacy_hetzner_database_backup_days: '31',
      privacy_hetzner_file_backup_days: '32',
      privacy_hetzner_file_lock_days: '4000',
    },
    base: '/app',
    footer: Object.values(links),
    complete: true,
    hosting: 'own',
    cloudflare: true,
    hetznerMail: true,
    copies: { database: '31', backup: '32', lock: '4000' },
  },
  {
    name: 'email missing, imprint address set',
    variables: {
      imprint_url: links.imprint_url,
      ...withoutEmail,
      ...optional,
      privacy_self_hosting: 'true',
      privacy_hetzner_database_backup_days: '31',
    },
    base: '',
    footer: [links.imprint_url],
    complete: false,
    hosting: '',
    cloudflare: false,
    hetznerMail: false,
    copies: {},
  },
  {
    name: 'required operator values and provider name only',
    variables: { ...required, model_provider_name: 'Example Models' },
    base: '',
    footer: [],
    complete: true,
    hosting: '',
    cloudflare: false,
    hetznerMail: false,
    copies: {},
  },
  {
    name: 'rented server',
    variables: {
      release_notes_url: 'https://example.com/notes',
      docs_url: links.docs_url,
      ...required,
      model_provider_name: 'Example Models',
      model_provider_country: 'Switzerland',
      privacy_hetzner_hosting: 'true',
      privacy_hetzner_database_backup_days: '31',
    },
    base: '',
    footer: [links.docs_url],
    complete: true,
    hosting: 'rented',
    cloudflare: false,
    hetznerMail: false,
    copies: { database: '31' },
  },
  {
    name: 'both hosting settings',
    variables: {
      ...required,
      privacy_self_hosting: 'true',
      privacy_hetzner_hosting: 'true',
      privacy_hetzner_file_backup_days: '32',
      privacy_hetzner_file_lock_days: '4000',
      model_provider_country: 'Switzerland',
    },
    base: '',
    footer: [],
    complete: true,
    hosting: 'rented',
    cloudflare: false,
    hetznerMail: false,
    copies: { backup: '32', lock: '4000' },
  },
]

async function freePort(): Promise<number> {
  const server = createServer()
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const { port } = server.address() as AddressInfo
  await new Promise((done) => server.close(done))
  return port
}

async function start(test: Case): Promise<{ origin: string; stop: () => void }> {
  const port = await freePort()
  const origin = `http://127.0.0.1:${port}`
  const child = spawn(
    'static-server',
    [
      'serve',
      `--listen=127.0.0.1:${port}`,
      `--public-url=${origin}${test.base}`,
      `--manifest=${manifest}`,
      ...Object.entries(test.variables).map(([name, value]) => `--var=${name}=${value}`),
      root,
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  )
  let output = ''
  child.stdout.on('data', (data) => (output += data))
  child.stderr.on('data', (data) => (output += data))
  child.on('error', (error) => (output += error.message))
  for (let attempt = 0; attempt < 100 && child.exitCode === null; attempt++) {
    try {
      if ((await fetch(`${origin}${test.base}/healthz`)).ok) {
        return { origin, stop: () => child.kill() }
      }
    } catch {
      // Not listening yet.
    }
    await sleep(100)
  }
  child.kill()
  throw new Error(`static-server did not start: ${output}`)
}

async function run(browser: Browser, test: Case, problems: string[]): Promise<void> {
  const report = (problem: string) => problems.push(`${test.name}: ${problem}`)
  const expect = (ok: boolean, problem: string) => {
    if (!ok) report(problem)
  }
  const server = await start(test)
  const site = `${server.origin}${test.base}`

  const open = async (options: BrowserContextOptions = {}): Promise<Page> => {
    const context = await browser.newContext({ locale: 'de-DE', ...options })
    await context.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (event) => {
        console.error(`CSP violation: ${event.violatedDirective} ${event.blockedURI}`)
      })
    })
    const page = await context.newPage()
    const where = () => new URL(page.url()).pathname
    page.on('console', (message) => {
      if (message.type() === 'error' || /hydration|CSP violation/i.test(message.text())) {
        report(`${where()}: console: ${message.text()}`)
      }
    })
    page.on('pageerror', (error) => report(`${where()}: page error: ${error.message}`))
    // A navigation gives up the requests of the page it leaves. Without JavaScript, Chromium reports
    // the preload of a script as failed.
    page.on('requestfailed', (request) => {
      const error = request.failure()?.errorText
      if (error === 'net::ERR_ABORTED' || options.javaScriptEnabled === false) return
      report(`request failed: ${request.url()}: ${error}`)
    })
    page.on('response', (response) => {
      if (response.status() >= 400) report(`${response.url()} answered ${response.status()}`)
    })
    return page
  }
  const load = async (page: Page, path: string) => {
    await page.goto(`${site}${path}`, { waitUntil: 'networkidle' })
  }

  async function checkPreview(page: Page, hydrated: boolean) {
    const trigger = page.getByRole('button', { name: 'Fußzeile vergrößern' })
    const box = await trigger.boundingBox()
    expect(
      !!box && box.width > 0 && Math.abs(box.height - (box.width * 133) / 990) < 1,
      'preview ratio changed',
    )
    const images = trigger.locator('img')
    expect((await images.count()) === Number(hydrated), 'preview must wait for hydration')
    if (hydrated)
      expect(
        (await images.getAttribute('src')) === `${test.base}/footer-dark-preview.png`,
        'unexpected dark preview',
      )
  }

  async function providerReturn() {
    if (test !== cases[0]) return
    for (const mode of ['redirect', 'factor', 'failure', 'navigation', 'left']) {
      const page = await open({ colorScheme: mode === 'factor' ? 'dark' : 'light' })
      page.setDefaultTimeout(6000)
      let starts = 0
      let reads = 0
      let redirects = 0
      const landing = '/account/return'
      const destination = site + '/account/destination/'
      await page.context().addCookies([{ url: site, name: 'demo-server', value: 'yes' }])
      await page.route('**/demo/auth/v1/**', async (route) => {
        if (route.request().url().endsWith('/start')) {
          starts++
          return route.fulfill({
            json: {
              authorization_url: 'https://provider.invalid/',
              attempt_id: '01942ae0-65ad-7111-8111-123456789abc',
            },
          })
        }
        reads++
        expect(
          page.url() === site + landing + '/',
          mode + ' did not clean the address before redemption',
        )
        if (mode === 'factor' || mode === 'left')
          return route.fulfill({
            status: 202,
            json: {
              kind: 'login',
              challenge: 'a'.repeat(43),
              expires_at: new Date(Date.now() + 60000).toISOString(),
            },
          })
        return route.fulfill({
          status: mode === 'failure' ? 202 : 200,
          json:
            mode === 'failure'
              ? {}
              : { id: '01945000-1234-7001-8000-012345678901', email: 'reader@example.com' },
        })
      })
      await page.route('https://provider.invalid/**', (route) =>
        route.fulfill({
          status: 302,
          headers: { location: site + landing + (mode === 'redirect' ? '' : '/') + '?marker=1' },
        }),
      )
      page.on('response', (response) => {
        if (
          response.url() === site + landing + '?marker=1' &&
          response.status() === 301 &&
          new URL(response.headers().location!, site).href === site + landing + '/?marker=1'
        )
          redirects++
      })
      try {
        if (mode === 'navigation')
          await page.addInitScript(() => sessionStorage.setItem('reject-navigation', 'yes'))
        await page.goto(destination)
        const button = page.getByRole('button', { name: 'Sign in with Example ID' })
        await button.press('Enter')
        if (mode === 'factor' || mode === 'left') {
          await page.getByRole('button', { name: 'Recovery code' }).press('Enter')
          await page.getByLabel('Recovery code', { exact: true }).fill('abcde-23456')
          if (mode === 'left')
            await page.evaluate(() =>
              history.replaceState(history.state, '', '/account/elsewhere/'),
            )
          await page.keyboard.press('Enter')
        }
        if (mode === 'navigation') {
          await page.waitForFunction(() => sessionStorage.getItem('demo-flow') === 'signed')
          const main = page.locator('main')
          await main.getByRole('status').filter({ hasText: 'Please wait…' }).waitFor()
          expect(
            (await main.getByRole('button').count()) === 0 &&
              !(await main.innerText()).includes('Request succeeded.'),
            'unexpected account screen during navigation',
          )
          await page.evaluate(() => window.dispatchEvent(new Event('continue-navigation')))
        }
        if (mode === 'left') {
          await page.getByRole('button', { name: 'Profile', exact: true }).waitFor()
          expect(page.url() === site + '/account/elsewhere/', 'return replaced a different route')
        } else if (mode === 'failure' || mode === 'navigation') {
          await page.getByRole('button', { name: 'Try again' }).waitFor()
          expect((await page.locator('main button').count()) === 1, 'expected only retry')
          await page.getByRole('button', { name: 'Try again' }).press('Enter')
          await page.waitForURL(mode === 'navigation' ? destination : site + '/account/sign-in/')
        } else {
          await page.waitForURL(destination)
          await page.getByRole('heading', { name: 'Reports' }).waitFor()
        }
        await page.goto(site + landing + '/?marker=1')
        await page.getByRole('link', { name: 'Try again' }).waitFor()
        expect(
          page.url() === site + landing + '/' &&
            starts === 1 &&
            reads === 1 &&
            redirects === Number(mode === 'redirect'),
          mode + ' failed redirect or single-use check',
        )
      } finally {
        await page.context().close()
      }
    }
  }
  const startPages = async () => {
    const choices: { languages: string[]; stored?: string; want: string }[] = [
      { languages: ['de-AT', 'en-US'], want: 'de-DE' },
      { languages: ['en-GB', 'de-DE'], want: 'en-US' },
      { languages: ['fr-FR'], want: 'de-DE' },
      { languages: ['de-DE'], stored: 'en-US', want: 'en-US' },
      { languages: ['en-US'], stored: 'xx-XX', want: 'en-US' },
    ]
    for (const { languages, stored, want } of choices) {
      const page = await open({ locale: languages[0] })
      await page.addInitScript(
        ([list, key, value]) => {
          Object.defineProperty(navigator, 'languages', { get: () => list })
          if (value) window.localStorage.setItem(key as string, value as string)
        },
        [languages, localeKey, stored ?? ''] as const,
      )
      const given = `${languages.join(', ')}${stored ? ` and the stored ${stored}` : ''}`
      for (const path of ['', '/imprint', '/privacy']) {
        await page.goto(`${site}${path}/?q=1#part`, { waitUntil: 'commit' })
        const target = `${site}/${want}${path}`
        try {
          await page.waitForURL((url) =>
            url.href.startsWith(`${server.origin}${test.base}/${want}`),
          )
          await page.waitForLoadState('networkidle')
        } catch {
          report(`start page ${path || '/'} with ${given} stayed at ${page.url()}`)
          continue
        }
        const url = new URL(page.url())
        expect(
          `${url.origin}${url.pathname}`.replace(/\/$/, '') === target &&
            url.search === '?q=1' &&
            url.hash === '#part',
          `start page ${path || '/'} with ${given} led to ${page.url()}, not ${target}?q=1#part`,
        )
        const preferred = await page.getByRole('main').getAttribute('data-preferred-locale')
        expect(
          preferred === want,
          `preferredLocale on ${url.pathname} with ${given} is ${preferred}, not ${want}`,
        )
      }
      await page.context().close()
    }

    const page = await open({ javaScriptEnabled: false })
    await page.goto(`${site}/de-DE`)
    await checkPreview(page, false)
    await page.goto(`${site}/imprint/`)
    await page.getByRole('link', { name: 'English' }).click()
    await page.waitForLoadState('networkidle')
    expect(
      new URL(page.url()).pathname.replace(/\/$/, '') === `${test.base}/en-US/imprint`,
      `without JavaScript the link English led to ${page.url()}`,
    )
    await page.context().close()
  }

  // `own` is the own link of the footer, which only the start page of a language has.
  const footerLinks = async (page: Page, where: string, own: string[] = []) => {
    const found = await page
      .locator('footer[data-legacy] nav a')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('href')))
    expect(
      JSON.stringify(found) === JSON.stringify([...own, ...test.footer]),
      `${where}: the footer links to ${JSON.stringify(found)}`,
    )
    const navigations = await page.locator('footer[data-legacy] nav').count()
    const wanted =
      Number(own.length > 0 || test.footer.some((href) => /repository|docs/.test(href))) +
      Number(test.footer.some((href) => /imprint|privacy/.test(href)))
    expect(navigations === wanted, `${where}: the footer has ${navigations} navigations`)

    const versions = page.locator('footer[data-versioned]')
    expect((await versions.count()) === 2, `${where}: missing versioned footer`)
    const { imprint_url, privacy_url, release_notes_url } = test.variables
    const project = own.length ? ['https://example.com/guide'] : []
    const legal = [imprint_url, privacy_url].filter(Boolean)
    for (const footer of await versions.all()) {
      const items = footer.locator('nav li')
      expect(
        (await items.count()) === project.length + legal.length + 1,
        `${where}: wrong navigation item count`,
      )
      const hrefs = await footer
        .locator('a')
        .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')))
      expect(
        JSON.stringify(hrefs) ===
          JSON.stringify([...project, ...legal, release_notes_url].filter(Boolean)),
        `${where}: wrong links ${hrefs}`,
      )
      const item = items.last()
      const visible = item.getByText('v0.4.0', { exact: true }).filter({ visible: true })
      expect((await visible.count()) === 1, `${where}: expected one visible version`)
      expect(
        (await item.getByRole('link', { name: 'Version 0.4.0' }).count()) ===
          Number(Boolean(release_notes_url)),
        `${where}: wrong version link`,
      )
      expect(!/__ss/.test(await footer.innerHTML()), `${where}: footer placeholder`)
    }

    // The two slots of the header and the slot of the footer hold the address of the repository.
    const inSlots = await page
      .locator('[data-slot-link]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('href')))
    const repository = test.variables.repository_url
    expect(
      JSON.stringify(inSlots) === JSON.stringify(repository ? Array(3).fill(repository) : []),
      `${where}: the slots link to ${JSON.stringify(inSlots)}`,
    )
  }

  const structured = async (
    page: Page,
    german: boolean,
    late = false,
    year = new Date().getFullYear(),
  ) => {
    const settings = test.variables
    const privacy = /\/imprint\/?$/.test(page.url())
      ? `${test.base}/${german ? 'de-DE' : 'en-US'}/privacy`
      : settings.privacy_url
    const sentences = {
      'Apache-2.0': german
        ? 'Open Source unter der Apache License 2.0.'
        : 'Open source under the Apache License 2.0.',
      'Elastic-2.0': german
        ? 'Quellcode einsehbar unter der Elastic License 2.0.'
        : 'Source available under the Elastic License 2.0.',
      reserved: german ? 'Alle Rechte vorbehalten.' : 'All rights reserved.',
    }
    for (const [kind, sentence] of Object.entries(sentences)) {
      const footer = page.locator(`footer[data-license="${kind}"]`)
      const project = [settings.docs_url, kind === 'Apache-2.0' && settings.repository_url].filter(
        Boolean,
      )
      const license = kind !== 'reserved' && settings.license_url
      const legal = [
        settings.imprint_url,
        privacy,
        late ? 'https://example.com/late' : settings.terms_url,
      ].filter(Boolean)
      const expected = [...project, ...legal, license].filter(Boolean)
      const labels = [
        settings.docs_url && (german ? 'Dokumentation' : 'Documentation'),
        kind === 'Apache-2.0' && settings.repository_url && (german ? 'Quellcode' : 'Source code'),
        settings.imprint_url && (german ? 'Impressum' : 'Imprint'),
        privacy && (german ? 'Datenschutz' : 'Privacy'),
        (late || settings.terms_url) && (german ? 'Nutzungsbedingungen' : 'Terms'),
        license && (kind === 'Apache-2.0' ? 'Apache License 2.0' : 'Elastic License 2.0'),
      ].filter(Boolean)
      const result = await footer.evaluate((element) => ({
        labels: Array.from(element.querySelectorAll('a'), (a) => a.innerText),
        hrefs: Array.from(element.querySelectorAll('a'), (a) => a.getAttribute('href')),
        blocks: Array.from(
          element.querySelectorAll<HTMLElement>(':scope > div > p, :scope > div > div:has(p), nav'),
          (item) =>
            item.matches('nav')
              ? item.getAttribute('aria-label')
              : item.innerText.replace(/\s+/g, ' '),
        ),
        fits: element.scrollWidth <= element.clientWidth,
      }))
      const blocks = [
        kind !== 'reserved' &&
          (german ? 'Beispiel Rechnungen schreiben' : 'Example Write invoices'),
        project.length && (german ? 'Projekt' : 'Project'),
        legal.length && (german ? 'Rechtliches' : 'Legal'),
        sentence,
        `© ${year} Simon Ostendorf`,
      ].filter(Boolean)
      expect(
        JSON.stringify(result.blocks) === JSON.stringify(blocks),
        `${kind}: unexpected footer order or text ${JSON.stringify(result.blocks)}`,
      )
      expect(
        JSON.stringify(result.hrefs) === JSON.stringify(expected),
        `${kind}: links to ${result.hrefs}`,
      )
      expect(
        JSON.stringify(result.labels) === JSON.stringify(labels),
        `${kind}: link labels ${result.labels}`,
      )
      expect(result.fits, `${kind}: footer overflows`)
    }
  }

  const modelProvider = async (page: Page, language: string) => {
    const german = language === 'de-DE'
    const where = `${language} model section`
    const section = page.locator('section#model')
    expect(await section.isVisible(), where + ' is missing')
    expect(!(await page.content()).includes('__ss_model_provider_'), where + ' holds a marker')
    const name = test.variables.model_provider_name
    const country =
      test.variables.model_provider_country ||
      test.variables[german ? 'model_provider_country_de_de' : 'model_provider_country_en_us']
    const provider = german
      ? 'Anbieter des Modells und damit Empfänger dieser Daten:'
      : 'The provider of the model, and with that the recipient of this data:'
    const label = german ? 'Land:' : 'Country:'
    const suffix = country ? ` ${label} ${country}.` : ''
    const introductions = {
      default: provider,
      shared: german ? 'Anbieter des gemeinsamen Modells:' : 'Shared model provider:',
    }
    for (const [variant, introduction] of Object.entries(introductions)) {
      const example = section.locator(`[data-provider="${variant}"]`)
      const context = `${where} (${variant})`
      expect((await example.count()) === 1, context + ' needs one example')
      const texts = await example.locator('p[data-model-provider]').allInnerTexts()
      expect(texts.length === Number(Boolean(name)), context + ' has the wrong paragraph count')
      const expected = name ? `${introduction} ${name}.${suffix}` : ''
      const actual = texts.join(' ').replace(/\s+/g, ' ').trim()
      expect(actual === expected, `${context} expected "${expected}", got "${actual}"`)
      expect(
        actual.split(label).length - 1 === Number(Boolean(name && country)),
        context + ' has the wrong country label count',
      )
    }
  }

  // What a legal page shows, in the language of its address.
  const legalPage = async (page: Page, kind: 'imprint' | 'privacy', language: string) => {
    const where = `${kind} in ${language}`
    const german = language === 'de-DE'
    const main = page.locator('main')
    const text = await main.innerText()
    expect(!/__ss|undefined|\bnull\b/.test(text), `${where}: the text holds a placeholder`)
    const empty = await page.locator('a, button, h1, h2, li, main p').evaluateAll((elements) =>
      elements
        .filter((element) => {
          const name = element.getAttribute('aria-label') ?? element.textContent ?? ''
          return name.trim() === ''
        })
        .map((element) => element.outerHTML.slice(0, 80)),
    )
    expect(empty.length === 0, `${where}: empty elements ${JSON.stringify(empty)}`)
    await headerLinks(page, german, where)
    await footerLinks(page, where)
    if (!test.footer.length) {
      expect(
        await page.locator('footer[data-legacy] > div > div').last().isHidden(),
        'empty navigation takes space',
      )
    }
    await structured(page, german)

    if (!test.complete) {
      const title =
        kind === 'imprint' ? (german ? 'Impressum' : 'Imprint') : german ? 'Datenschutz' : 'Privacy'
      const missing = german
        ? 'Diese Installation hat keine Angaben zum Betreiber.'
        : 'This installation names no operator.'
      const shown = text.split(/\n+/).join(' | ')
      expect(shown === `${title} | ${missing}`, `${where}: the page shows ${shown}`)
      return
    }
    for (const value of [required.operator_name, required.operator_email]) {
      expect(text.includes(value), `${where}: ${value} is missing`)
    }
    const notice = main.locator('#consumer-dispute-resolution')
    if (kind === 'imprint') {
      const heading = german
        ? 'Verbraucherstreitbeilegung/Universalschlichtungsstelle'
        : 'Consumer dispute resolution'
      const paragraph = german
        ? 'Wir sind weder verpflichtet noch bereit, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.'
        : 'We are neither obliged nor willing to take part in dispute resolution proceedings before a consumer arbitration board.'
      expect((await notice.count()) === 1, `${where}: expected one dispute resolution notice`)
      expect(
        (await notice.getByRole('heading').innerText()) === heading,
        `${where}: notice heading`,
      )
      expect((await notice.locator('p').innerText()) === paragraph, `${where}: notice text`)
      expect((await notice.getByRole('link').count()) === 0, `${where}: link in the notice`)
      const previous = notice.locator('xpath=../preceding-sibling::*[1]')
      expect(
        (await previous.getByRole('link').innerText()) === required.operator_email,
        `${where}: the notice must follow the contact details`,
      )
    } else {
      expect(
        (await notice.count()) === 0,
        `${where}: dispute resolution notice on the privacy page`,
      )
    }
    const all = Object.keys(test.variables).some((name) => name in optional)
    if (!all) {
      for (const label of optionalLabels) {
        // The text of the privacy policy names some of these words itself.
        if (kind === 'imprint') {
          expect(!text.includes(label), `${where}: the label ${label} shows without a value`)
        }
      }
      if (kind === 'privacy') {
        const block = await page.locator('#responsible-body').innerText()
        for (const label of optionalLabels) {
          expect(!block.includes(label), `${where}: the label ${label} shows without a value`)
        }
      }
    } else {
      const values =
        kind === 'imprint'
          ? [
              optional.operator_phone,
              optional.operator_representative,
              optional.operator_register,
              optional.operator_vat_id,
              optional.operator_content_responsible,
            ]
          : [optional.operator_phone, optional.operator_data_protection]
      // The old German text has no country, the English one has it.
      if (!german) values.push(optional.operator_country)
      for (const value of values) expect(text.includes(value), `${where}: ${value} is missing`)
      expect(
        !german || !text.includes(optional.operator_country),
        `${where}: the German text names the country`,
      )
    }
    if (kind === 'privacy') {
      await modelProvider(page, language)
      const blocks = {
        hosting: test.hosting === 'own',
        'hosting-rented': test.hosting === 'rented',
        'server-logs': test.hosting !== '',
        cloudflare: test.cloudflare,
      }
      for (const [id, visible] of Object.entries(blocks)) {
        const count = await page.locator(`#${id}:visible`).count()
        expect(
          count === Number(visible),
          `${where}: ${count} visible blocks #${id}, expected ${Number(visible)}`,
        )
      }
      const { database, backup, lock } = test.copies
      const numbers = [database, backup, lock].filter(Boolean).length
      const blockCount = await page.locator('#copies-at-hetzner:visible').count()
      expect(
        blockCount === Number(numbers > 0),
        `${where}: ${blockCount} visible blocks #copies-at-hetzner, expected ${Number(numbers > 0)}`,
      )
      if (numbers === 0) {
        const count = await page.locator('#copies-at-hetzner').count()
        expect(count === 0, `${where}: #copies-at-hetzner is in the page without a number`)
      } else {
        const block = page.locator('#copies-at-hetzner')
        const paragraphs = await block.locator('p').count()
        // The introduction, the legal basis and one paragraph for each number.
        expect(
          paragraphs === 2 + numbers,
          `${where}: #copies-at-hetzner has ${paragraphs} paragraphs, expected ${2 + numbers}`,
        )
        const shown = (await block.innerText()).replace(/\s+/g, ' ')
        const phrases = [
          [database, german ? 'bis zu 31 Tage' : 'up to 31 days'],
          [backup, german ? 'bis zu 32 Tage' : 'up to 32 days'],
          [lock, german ? 'für 4000 Tage' : 'for 4000 days'],
        ] as const
        for (const [number, phrase] of phrases) {
          expect(
            shown.includes(phrase) === Boolean(number),
            `${where}: #copies-at-hetzner ${number ? 'lacks' : 'holds'} "${phrase}"`,
          )
        }
        const files = german ? 'Belege und Logos' : 'receipts and logos'
        expect(
          shown.includes(files) === Boolean(backup || lock),
          `${where}: wrong word for the files in #copies-at-hetzner`,
        )
      }
      const privateNetwork = german ? 'privates Netz' : 'private network'
      if (test.cloudflare) {
        const cloudflare = await page.locator('#cloudflare').innerText()
        expect(
          cloudflare.replace(/\s+/g, ' ').includes(privateNetwork),
          `${where}: #cloudflare says nothing on a private network`,
        )
      }
      const tls = await page.locator('#tls').innerText()
      expect(
        tls.replace(/\s+/g, ' ').includes(privateNetwork) === test.cloudflare,
        `${where}: wrong text on a private network in #tls`,
      )
      const contact = await page.locator('#contact-by-email').innerText()
      expect(
        tls.includes('Cloudflare') === test.cloudflare,
        `${where}: wrong Cloudflare text in #tls`,
      )
      expect(
        contact.includes(german ? 'Mailserver' : 'mail server') === test.hetznerMail,
        `${where}: wrong mail server in #contact-by-email`,
      )
      if (test.hosting) {
        const logs = await page.locator('#server-logs').innerText()
        expect(
          logs.includes(german ? '30 Tagen' : '30 days') === (test.hosting === 'own'),
          `${where}: wrong deletion period in #server-logs`,
        )
        expect(
          logs.includes(german ? 'automatisch gelöscht' : 'deleted automatically'),
          `${where}: missing log deletion text in #server-logs`,
        )
      }
      for (const id of ['responsible-body', 'withdraw-consent', 'tls', 'local-storage']) {
        expect((await page.locator(`#${id}`).count()) === 1, `${where}: #${id} is missing`)
      }
    }
  }

  // Apps can pass longer titles than the playground does. A line break may fall between words.
  const privacyTitles = async (page: Page) => {
    for (const [language, title] of [
      ['de-DE', 'Datenschutzerklärung'],
      ['en-US', 'Privacy policy'],
    ] as const) {
      await load(page, `/${language}/privacy`)
      const heading = page.getByRole('heading', { level: 1 })
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 844 })
        const words = await heading.evaluate((element, title) => {
          const text = document.createTextNode(title)
          element.replaceChildren(text)
          const range = document.createRange()
          return Array.from(title.matchAll(/\S+/g), (match) => {
            range.setStart(text, match.index)
            range.setEnd(text, match.index + match[0].length)
            return { word: match[0], lines: range.getClientRects().length }
          })
        }, title)
        for (const { word, lines } of words) {
          expect(lines === 1, `/${language}/privacy at ${width}px: ${word} spans ${lines} lines`)
        }
      }
    }
  }

  const headerLinks = async (page: Page, german: boolean, where: string) => {
    const header = page.getByRole('banner')
    const { docs_url: docs, repository_url: repository } = test.variables
    const label = german ? 'Dokumentation' : 'Documentation'
    const home = german ? 'Beispiel' : 'Example'
    const start = `${test.base}/${german ? 'de-DE' : 'en-US'}`
    const expected = [start, docs, repository, start, repository].filter(Boolean)
    const actual = await header
      .getByRole('link')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')))
    expect(
      JSON.stringify(actual) === JSON.stringify(expected),
      `${where}: header links to ${JSON.stringify(actual)}`,
    )
    const link = (name: string) => header.getByRole('link', { name, exact: true })
    expect(
      (await header.getByRole('link').first().and(link(home)).count()) === 1,
      `${where}: expected ${home} first`,
    )
    expect(
      (await link(label).count()) === Number(Boolean(docs)),
      `${where}: unexpected count for ${label}`,
    )
    if (docs && (await link(label).count()) === 1) {
      expect(
        (await link(label).getAttribute('href')) === docs,
        `${where}: wrong destination for ${label}`,
      )
    }
  }

  // The legal pages, loaded and then switched to the other language in the browser.
  const legalPages = async () => {
    const page = await open()
    for (const kind of ['imprint', 'privacy'] as const) {
      await load(page, `/de-DE/${kind}`)
      await legalPage(page, kind, 'de-DE')
      const stored = await page.evaluate((key) => localStorage.getItem(key), localeKey)
      if (kind === 'imprint') expect(stored === null, `${localeKey} is ${stored} before a choice`)
      for (const [button, name, code] of [
        ['Sprache', 'English', 'en-US'],
        ['Language', 'Deutsch', 'de-DE'],
      ] as const) {
        // Keep the nodes to catch remounts, which would lose focus and unsaved input.
        const slotLinks = await page.locator('[data-slot-link]').elementHandles()
        await page.getByRole('button', { name: button, exact: true }).click()
        await page.getByRole('menuitemradio', { name }).click()
        // static-server redirects a directory to its address with a slash.
        await page.waitForURL((url) => url.href.replace(/\/$/, '') === `${site}/${code}/${kind}`)
        await page.waitForFunction((lang) => document.documentElement.lang === lang, code)
        await page.waitForLoadState('networkidle')
        const choice = await page.evaluate((key) => localStorage.getItem(key), localeKey)
        expect(choice === code, `${localeKey} is ${choice} after the choice of ${code}`)
        const label = code === 'de-DE' ? 'Quellcode' : 'Source code'
        for (const link of slotLinks) {
          const text = await link.evaluate((element) => element.isConnected && element.textContent)
          expect(
            text === label,
            `${kind}: changing language to ${code} did not update a dynamic slot link in place`,
          )
        }
        await legalPage(page, kind, code)
      }
      await load(page, `/en-US/${kind}`)
      // The visitor chose German, even though the address is English.
      const preferred = await page.getByRole('main').getAttribute('data-preferred-locale')
      expect(preferred === 'de-DE', `preferredLocale on /en-US/${kind} is ${preferred}, not de-DE`)
      await legalPage(page, kind, 'en-US')
    }
    if (test.complete) await privacyTitles(page)
    const cookies = await page.context().cookies()
    expect(cookies.length === 0, `cookies: ${cookies.map((cookie) => cookie.name).join(', ')}`)
    await page.context().close()
  }

  // Only the mail paragraph and the block on the copies may name Hetzner. Count attributes
  // and comments too, and check both before JavaScript can change the served page.
  const servedPrivacy = async () => {
    const page = await open({ javaScriptEnabled: false })
    for (const language of ['de-DE', 'en-US']) {
      const path = `/${language}/privacy/`
      const response = await page.goto(`${site}${path}`)
      if (!response?.ok()) {
        report(`${path} answered ${response?.status() ?? 'without a response'}`)
        continue
      }
      await headerLinks(page, language === 'de-DE', path)
      await structured(page, language === 'de-DE')
      if (test.complete) await modelProvider(page, language)
      const mentions = (await response.text()).match(/hetzner/gi)?.length ?? 0
      // The number in the block is taken from the page, because its ID holds the name too.
      let inBlock = 0
      if (test.complete && Object.keys(test.copies).length > 0) {
        const html = await page
          .locator('#copies-at-hetzner')
          .evaluate((element) => element.outerHTML)
        inBlock = html.match(/hetzner/gi)?.length ?? 0
      }
      const expected = inBlock + Number(test.hetznerMail)
      expect(mentions === expected, `${path} names Hetzner ${mentions} times, expected ${expected}`)
      if (test.hetznerMail) {
        const mail = page.locator('#contact-by-email p:visible').filter({
          hasText: language === 'de-DE' ? 'Mailserver' : 'mail server',
        })
        expect(
          (await mail.filter({ hasText: /Hetzner Online GmbH/ }).count()) === 1,
          `${path} does not name Hetzner Online GmbH in the mail server paragraph`,
        )
      }
    }
    await page.context().close()
  }

  async function checkFooterLayout(page: Page) {
    for (const width of [768, 1280, 320]) {
      await page.setViewportSize({ width, height: 740 })
      const results = await page.locator('footer').evaluateAll((footers) =>
        footers.map((footer) => {
          const container = footer.firstElementChild!
          const row = container.querySelector(':scope > div:not(:has(p))')!
          const links = Array.from(
            row.querySelectorAll('nav li > a, nav li span[aria-hidden="true"]'),
          ).filter((item) => item.getClientRects().length > 0)
          const tops = links.map((link) => {
            const range = document.createRange()
            range.selectNodeContents(link)
            return range.getBoundingClientRect().top
          })
          const fits = container.scrollWidth <= container.clientWidth
          const label = links[0]?.firstChild
          let longFits = true
          if (label instanceof Text) {
            const original = label.data
            label.data = original.repeat(20)
            longFits = container.scrollWidth <= container.clientWidth
            label.data = original
          }
          return {
            fits: fits && longFits,
            groups: row.querySelectorAll('nav').length,
            height: row.getBoundingClientRect().height,
            tops,
          }
        }),
      )
      for (const { fits, groups, height, tops } of results) {
        expect(fits, `footer overflows at ${width}px`)
        expect(
          groups ? height > 0 : height === 0,
          `unexpected row height ${height} for ${groups} groups`,
        )
        if (groups === 2 && tops.length > 1) {
          const spread = Math.max(...tops) - Math.min(...tops)
          if (width >= 768) expect(spread <= 1, `links at ${tops} at ${width}px`)
          else if (tops.length >= 4) expect(spread > 1, 'phone links did not wrap')
        }
      }
    }
  }

  // A browser in a later year than the build shows its own year, without a message.
  const laterYear = async () => {
    const page = await open({ colorScheme: 'dark' })
    await page.setViewportSize({ width: 360, height: 740 })
    await page.clock.setFixedTime(new Date('2041-06-15T12:00:00Z'))
    await load(page, '/de-DE')
    await checkPreview(page, true)
    const footer = await page.locator('footer[data-legacy]').innerText()
    expect(footer.includes('© 2041 Example'), `in 2041 the footer says ${footer}`)
    await footerLinks(page, 'start in 2041', [`${test.base}/de-DE`])
    await structured(page, true, false, 2041)
    await checkFooterLayout(page)
    const toggle = page.locator('[data-late]')
    await toggle.click()
    await structured(page, true, true, 2041)
    for (const anchor of await page.locator('footer[data-license] a').all()) {
      await page.keyboard.press('Tab')
      expect(
        await anchor.evaluate(
          (el) => el.matches(':focus-visible') && getComputedStyle(el).boxShadow !== 'none',
        ),
        'unexpected tab order or missing focus ring',
      )
    }
    await toggle.click()
    await structured(page, true, false, 2041)
    await page.context().close()
  }

  try {
    for (const part of [providerReturn, startPages, legalPages, servedPrivacy, laterYear]) {
      try {
        await part()
      } catch (error) {
        report(`the check failed: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  } finally {
    server.stop()
  }
}

const problems: string[] = []
const browser = await chromium.launch()
try {
  await Promise.all(
    cases.map((test) =>
      run(browser, test, problems).catch((error: unknown) => {
        problems.push(`${test.name}: ${error instanceof Error ? error.message : String(error)}`)
      }),
    ),
  )
} finally {
  await browser.close()
}

if (problems.length > 0) {
  for (const problem of new Set(problems)) console.error(`check_site: ${problem}`)
  process.exit(1)
}
console.log(
  `check_site: ${cases.length} deployments behind static-server: start page, header, footer and legal pages as set, no violation, no error, no hydration message and no failed request`,
)
