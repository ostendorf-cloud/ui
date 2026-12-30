// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import type { Page } from '@playwright/test'
import { checkLayout } from '../scripts/layout.mjs'

const faults = `
<style>
body { margin: 0 }
.card { border: 1px solid; border-radius: 8px; padding: 20px; background: white }
#account { border: none; border-radius: 0; background: silver; padding: 10px; width: 75% }
#wide { width: 1201px; box-sizing: border-box }
#gap { display: flex; justify-content: space-between }
#cut { overflow: hidden; width: 40px; white-space: nowrap }
#overlap { position: relative; left: -12px }
ul { width: 50% }
</style>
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
<ul id="expenses"><li data-layout-record="contract:7"><a href="/contracts/7">Expense</a></li></ul>
<ul><li data-layout-record="contract:7"><button>Income</button></li></ul>
<ol><li id="one"><a href="/detail/1">Same name</a></li>
<li id="two"><a href="/detail/2">Same name</a></li>
<li id="repeat"><a href="/detail/1">Another name</a></li></ol>
<div hidden><button data-layout-control="user-menu language sign-out">Hidden</button></div>
</main>`

export async function checkLayoutFixtures(page: Page, origin: string) {
  const url = origin + '/layout-faults'
  let loads = 0
  await page.route(url, (route) => {
    loads++
    return route.fulfill({ contentType: 'text/html', body: faults })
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
          'controls button vs link',
          'duplicate record (2)',
          '#repeat duplicate record (2) at #one',
          '#cut clipped Width',
          '#first overlaps #overlap',
        ])
          assert.ok(messages.includes(expected), prefix + expected)
        assert.equal(messages.includes('label gap'), width > 390)
        assert.equal(messages.includes('#expenses frame right'), width >= 1920)
        assert.equal(messages.includes('html scroll width'), width === 390)
        assert.equal(messages.includes('field 900px'), false)
        assert.equal(messages.includes('#two duplicate record'), false)
      }
    }
    return true
  })
  assert.equal(loads, 2)
  await page.unroute(url)
  console.log('checkLayoutFixtures: all faults reported in both themes with two loads')
}
