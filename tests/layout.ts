// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import type { Page } from '@playwright/test'
import { checkLayout } from '../scripts/layout.mjs'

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
</div>`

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
          '#first overlaps #overlap',
        ])
          assert.ok(messages.includes(expected), prefix + expected)
        assert.equal(messages.includes('label gap'), width > 390)
        assert.equal(
          messages.includes('#settings-frame settings frame 2560px exceeds 1040px'),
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
        '<style>#short{margin:0} #stack .card,#table,#solo-card,#wrapped-column{width:100%} #intruder{display:none}</style>',
    }),
  )
  await checkLayout(page, [aligned])
  await page.unroute(aligned)
  console.log('checkLayoutFixtures: all faults reported in both themes with two loads')
}
