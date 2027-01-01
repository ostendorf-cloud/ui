// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import type { Page } from '@playwright/test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkLayout, checkLayoutCoverage } from '../scripts/layout.mjs'

const styles = `
<style>
body { margin: 0 }
.card { border: 1px solid; border-radius: 8px; padding: 20px; background: white }
#account { border: none; border-radius: 0; background: silver; padding: 10px; width: 75% }
#wide { width: 1201px; box-sizing: border-box }
#gap { display: flex; justify-content: space-between }
#cut { overflow: hidden; width: 40px; white-space: nowrap }
#overlap { position: relative; left: -12px }
#grid { display:grid; grid-template-columns: 1fr 1fr }
#grid .card { height:40px }
#short { margin-right:40px }
#stack .card, #table, #solo-card, #wrapped-column { width:50%; box-sizing:border-box }
#split-frame, #wrapped-split-frame { display:grid; grid-template-columns: 1fr 1fr }
#panel { position:relative }
#panel > a, #intruder { position:absolute; top:5px; right:5px; height:20px }
#intruder { right:100px }
ul { width: 50% }
#settings-frame { max-width: 1040px }
@media (min-width: 2560px) {
  #settings-frame { max-width: none }
  #settings-toggle { margin-left: 400px }
}
</style>`

const faults = `${styles}
<main>
<div><div class="card" id="normal">Normal</div><div class="card" id="account">Account</div></div>
<input id="wide"><input style="width: 900px" data-layout-wide="Long path">
<select id="select" style="width: 800px"></select>
<input type="file" id="file" style="width: 801px" data-layout-wide=" ">
<div id="gap"><label>Notifications</label><button id="action">Save</button></div>
<div id="cut">Clipped content</div>
<button id="first">First</button><button id="overlap">Next</button>
<button data-layout-control="user-menu language sign-out">Menu</button>
<button data-layout-control="user-menu language sign-out">Other menu</button>
<ul id="expenses"><li id="outgoing" data-layout-record="contract:7"><a href="/contracts/7">Expense</a></li></ul>
<ul><li id="incoming" data-layout-record="contract:7"><button>Income</button></li></ul>
<ol><li id="one"><a href="/detail/1">Same name</a></li>
<li id="two"><a href="/detail/2">Same name</a></li>
<li id="repeat"><a href="/detail/1">Another name</a></li></ol>
<div hidden><button data-layout-control="user-menu language sign-out">Hidden</button></div>
<table style="width:100%"><tbody>
<tr id="expense" data-layout-record="contract:8"><th scope="row">Expense</th><td><a href="/contracts/8">Details</a></td></tr>
<tr id="income" data-layout-record="contract:8"><th scope="row">Income</th><td><button>Details</button></td></tr>
</tbody></table>
</main>`

const panels = `
<main id="grid"><div class="card"></div><div class="card" id="above"></div>
<div class="card"></div><div class="card" id="short"></div></main>
<main id="stack"><div class="card"></div><div class="card"></div></main>
<main id="solo-frame"><div class="card" id="solo-card">
<table style="width:100%"><tr><td>Item</td></tr></table></div></main>
<main id="wrapped-frame"><div><div id="wrapped-column"><div class="card" id="wrapped-card">
<table style="width:100%"><tr><td>Item</td></tr></table></div></div><div>Below</div></div></main>
<main id="split-frame"><div class="card" id="split-card">
<table style="width:100%"><tr><td>Item</td></tr></table></div><div>Details</div></main>
<main id="wrapped-split-frame"><div><div class="card" id="wrapped-split-card">
<table style="width:100%"><tr><td>Item</td></tr></table></div></div><div>Details</div></main>
<main id="panel"><div class="card" id="base"><table id="table"><tr><td>Item</td></tr></table></div>
<a href="#panel">Link</a><button id="intruder">Save</button></main>`

const settings = `
<div id="settings-frame" data-layout-frame="settings">
  <div id="settings-card" class="card" style="width: 160px">
    <label for="settings-toggle">Alerts</label>
    <button id="settings-toggle" role="switch" aria-checked="false"></button>
  </div>
  <div class="card" id="tiles">
    <div><span data-layout-mark aria-hidden="true">A</span> Passkeys</div>
    <div style="display:grid;grid-template-columns:1fr 1fr">
      <div><span data-layout-mark id="grid-left">B</span></div>
      <div><span data-layout-mark id="grid-right">C</span></div>
    </div>
  </div>
  <div class="card" id="rows">
    <div><span data-layout-mark aria-hidden="true">A</span> Passkeys</div>
    <div><span data-layout-mark id="straight-tile">B</span> Password</div>
    <div style="padding-left: 12px"><span data-layout-mark id="shifted-tile">C</span> Second factor</div>
  </div>
</div>`

async function checkPageLimits(page: Page, origin: string) {
  const nestedFrame = (margin: string) =>
    `<div style="max-width:1500px;margin:${margin}"><div id="nested-frame" data-layout-frame="full" style="max-width:1200px;margin:auto">Content</div></div>`
  const cases = [
    [
      'wide',
      '<div id="wide-frame" data-layout-frame="full" style="max-width:1500px;margin:auto">Content</div>',
      '#wide-frame full frame 1500px exceeds 1280px',
    ],
    [
      'percent',
      '<div id="percent" data-layout-frame="full" style="max-width:90%;margin:auto">Content</div>',
      '#percent full frame',
    ],
    ['unframed', '<div id="unframed">Content</div>', '#unframed full frame'],
    ...['settings', 'account'].map((route) => [
      'unframed/' + route,
      '<div id="unframed" style="width:min(100%,1000px);margin:auto">Content</div>',
      '#unframed settings frame 1000px exceeds 880px',
    ]),
    [
      'account',
      '<div data-ui-account-page><div id="account-frame" data-layout-frame="full" style="max-width:1000px;margin:auto">Account</div></div>',
      '#account-frame settings frame 1000px exceeds 880px',
    ],
    [
      'center',
      '<div id="left-frame" data-layout-frame="full" style="max-width:1200px">Content</div>',
      '#left-frame page center',
    ],
    [
      'tabs',
      '<div data-layout-frame="settings" style="display:flex;max-width:880px;margin:auto"><nav id="old-tabs">Settings tabs</nav><div data-layout-frame="content">Settings card</div></div>',
      '#old-tabs settings tabs must be above',
    ],
    ...['<button role="switch">Off</button>', '<input>', '<button>Save</button>'].map(
      (control, index) => [
        'control-' + index,
        `<div data-layout-frame="settings" style="max-width:880px;margin:auto"><div class="card"><div data-layout-settings-row style="display:flex"><span data-layout-label>Setting</span><div style="margin-left:20%">${control}</div></div></div></div>`,
        'settings control right edge',
      ],
    ),
  ]
  cases.push(['nested', nestedFrame('0'), '#nested-frame page center'])
  const wrap = (body: string) =>
    styles +
    `<div style="display:grid;grid-template-columns: min(20vw,240px) 1fr"><nav>Navigation</nav><main style="min-width:0;padding:0 20px">${body}</main></div>`
  for (const [path, body, expected] of cases) {
    const url = origin + '/layout-' + path
    await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body: wrap(body) }))
    await assert.rejects(checkLayout(page, [url]), (error: Error) => {
      for (const width of [1920, 2560]) {
        assert.ok(
          error.message
            .split('\n')
            .some((line) => line.startsWith(`${url} ${width}px light `) && line.includes(expected)),
          error.message,
        )
      }
      return true
    })
    await page.unroute(url)
  }
  const centered = origin + '/layout-nested-centered'
  await page.route(centered, (route) =>
    route.fulfill({ contentType: 'text/html', body: wrap(nestedFrame('auto')) }),
  )
  await checkLayout(page, [centered])
  await page.unroute(centered)

  const url = origin + '/layout-settings-aligned'
  await page.route(url, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: wrap(`<div data-layout-frame="settings" style="max-width:880px;margin:auto">
        <nav data-layout-settings-tabs>Settings tabs</nav>
        <div data-layout-frame="content"><div class="card">
          <div data-layout-settings-row style="display:flex;justify-content:space-between">
            <span data-layout-label>Low balance</span>
            <div><input type="number" aria-label="Amount" style="width:60px"> <button role="switch" aria-label="Low balance">Off</button></div>
          </div>
          <ul style="box-sizing:border-box;width:100%"><li>Notifications</li></ul>
        </div></div></div>`),
    }),
  )
  await checkLayout(page, [url])
  await page.unroute(url)
}

function checkCoverage() {
  const directory = mkdtempSync(join(tmpdir(), 'ui-layout-'))
  try {
    for (const file of ['index.vue', 'settings.vue', '[id].vue'])
      writeFileSync(join(directory, file), '')
    assert.throws(() => checkLayoutCoverage(directory, ['/']), /Missing measured page \/settings/)
    assert.throws(
      () => checkLayoutCoverage(directory, ['/', '/settings'], { exceptions: { '[id].vue': ' ' } }),
      /Missing layout exception reason/,
    )
    checkLayoutCoverage(directory, ['/', '/settings'], {
      exceptions: { '[id].vue': 'Covered by an authenticated flow' },
    })
    checkLayoutCoverage(directory, ['/', '/settings', '/demo'], { routes: { '[id].vue': '/demo' } })
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

export async function checkLayoutFixtures(page: Page, origin: string) {
  const url = origin + '/layout-faults'
  let loads = 0
  await page.route(url, (route) => {
    loads++
    return route.fulfill({ contentType: 'text/html', body: faults + panels + settings })
  })
  await assert.rejects(checkLayout(page, [url]), (error: Error) => {
    const lines = error.message.split('\n')
    for (const theme of ['light', 'dark']) {
      for (const width of [390, 1280, 1920, 2560]) {
        const prefix = `${url} ${width}px ${theme} `
        const messages = lines.filter((line) => line.startsWith(prefix)).join('\n')
        for (const expected of [
          '#account borderTop',
          '#account borderRadius',
          '#account backgroundColor',
          '#account right',
          '#account content left',
          '#account content right',
          '#wide field 1201px exceeds 720px',
          '#select field 800px',
          '#file field 801px',
          '2 user-menu controls',
          '2 language controls',
          '2 sign-out controls',
          '#incoming controls button vs link at #outgoing',
          '#incoming duplicate record (2) at #outgoing',
          '#income controls button vs link at #expense',
          '#income duplicate record (2) at #expense',
          '#short right',
          '#short content right',
          '#base overlaps #intruder',
          '#repeat duplicate record (2) at #one',
          '#cut clipped Width',
          '#shifted-tile tile left',
          '#first overlaps #overlap',
        ])
          assert.ok(messages.includes(expected), prefix + expected)
        for (const id of ['straight-tile', 'grid-left', 'grid-right'])
          assert.equal(messages.includes(`#${id} tile left`), false, prefix + id)
        assert.equal(messages.includes('label gap'), width > 390)
        assert.equal(
          messages.includes('#settings-frame settings frame 2560px exceeds 880px'),
          width === 2560,
          prefix + 'settings frame limit',
        )
        assert.equal(
          messages.includes('#settings-toggle label gap'),
          width === 2560,
          prefix + 'settings switch gap',
        )
        for (const id of ['expenses', 'stack', 'table'])
          assert.equal(messages.includes('#' + id + ' frame right'), width >= 1920, prefix + id)
        for (const id of ['solo', 'wrapped'])
          assert.equal(
            messages.includes(
              `#${id}-card frame right ${width / 2}px vs ${width}px at #${id}-frame`,
            ),
            width >= 1920,
            prefix + id + '-card',
          )
        assert.equal(messages.includes('html scroll width'), width === 390)
        assert.equal(messages.includes('field 900px'), false)
        assert.equal(messages.includes('#two duplicate record'), false)
      }
    }
    return true
  })
  assert.equal(loads, 2)
  await page.unroute(url)
  const aligned = origin + '/layout-aligned'
  await page.route(aligned, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body:
        styles +
        panels +
        '<style>main{max-width:1280px;margin:auto} #short{margin:0} #stack .card,#table,#solo-card,#wrapped-column{width:100%} #intruder{display:none}</style>',
    }),
  )
  await checkLayout(page, [aligned])
  await page.unroute(aligned)
  await checkPageLimits(page, origin)
  checkCoverage()
  console.log('checkLayoutFixtures: all faults reported in both themes with two loads')
}
