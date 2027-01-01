// SPDX-License-Identifier: Apache-2.0

import { readdirSync } from 'node:fs'
import { sep } from 'node:path'

/** Require one measured URL or a reason for every Nuxt page file. */
export function checkLayoutCoverage(directory, urls, { routes = {}, exceptions = {} } = {}) {
  const files = readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.vue'))
    .map((file) => file.split(sep).join('/'))
  const measured = new Set(urls.map((url) => new URL(url, 'http://localhost').pathname))
  const faults = []
  if (!files.length) faults.push(`No page files in ${directory}`)
  for (const file of Object.keys({ ...routes, ...exceptions })) {
    if (!files.includes(file)) faults.push(`Unknown page file ${file}`)
  }
  for (const file of files) {
    if (Object.hasOwn(exceptions, file)) {
      if (!exceptions[file]?.trim()) faults.push(`Missing layout exception reason for ${file}`)
      continue
    }
    const route =
      routes[file] ?? ('/' + file.slice(0, -4)).replace(/\/index$/, '/').replace(/(.+)\/$/, '$1')
    if (!measured.has(route)) faults.push(`Missing measured page ${route} for ${file}`)
  }
  if (faults.length) throw new Error(faults.join('\n'))
}

/** Visit each URL once per theme and report all measurements together. */
export async function checkLayout(page, urls, ready) {
  if (!urls.length) throw new Error('Provide at least one page to check')
  const viewport = page.viewportSize()
  const faults = []
  try {
    for (const url of urls) {
      for (const theme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
        await page.setViewportSize({ width: 390, height: 900 })
        await page.goto(url)
        await ready?.(page, url, theme)
        for (const width of [390, 1280, 1920, 2560]) {
          if (width !== 390) await page.setViewportSize({ width, height: 900 })
          const messages = await page.evaluate(measure)
          for (const message of messages) faults.push(`${url} ${width}px ${theme} ${message}`)
        }
      }
    }
  } finally {
    await page.emulateMedia({ colorScheme: null, reducedMotion: null })
    if (viewport) await page.setViewportSize(viewport)
  }
  if (faults.length) throw new Error(faults.join('\n'))
}

async function measure() {
  await document.fonts.ready
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  const faults = []
  const style = (element) => getComputedStyle(element)
  const box = (element) => element.getBoundingClientRect()
  const px = (value) => Math.round(value * 100) / 100
  const name = (element) => {
    if (element.id) return '#' + element.id
    const parent = element.parentElement
    const slot = element.getAttribute('data-slot') || element.localName
    return parent
      ? name(parent) + ' > ' + slot + '[' + (Array.from(parent.children).indexOf(element) + 1) + ']'
      : slot
  }
  const visible = (element) => {
    const rect = box(element)
    return (
      rect.width > 1 &&
      rect.height > 1 &&
      element.checkVisibility({ visibilityProperty: true }) &&
      !element.closest('[inert], [aria-hidden=true]') &&
      style(element).opacity !== '0' &&
      style(element).clipPath !== 'inset(50%)'
    )
  }
  const all = (selector) => Array.from(document.querySelectorAll(selector)).filter(visible)
  const card = ':is([data-slot=card], [data-layout-card], .card)'
  const action =
    'button, a[href], [role=link], [role=button], [role=switch], [role=combobox], input, select, textarea'
  const row = 'li, tr, [role=row], [role=listitem], [data-layout-row], [data-layout-record]'
  const list = 'ul, ol, table, [role=list], [role=table], [data-layout-list]'
  const frame = '[data-layout-frame], main'
  const widthExemption =
    'nav, aside, dialog, [role=dialog], [data-layout-reading], [data-slot=sidebar-wrapper], [data-slot=calendar], [data-slot=range-calendar]'
  const lists = all(list).filter((element) => !element.parentElement.closest(list))
  const listCards = new Set(
    lists
      .filter((element) => !element.closest(widthExemption))
      .map((element) => element.closest(card)),
  )
  const content = (element) => {
    const rect = box(element)
    const css = style(element)
    return {
      left: rect.left + parseFloat(css.borderLeftWidth) + parseFloat(css.paddingLeft),
      right: rect.right - parseFloat(css.borderRightWidth) - parseFloat(css.paddingRight),
    }
  }
  const compare = (element, other, label, actual, expected) => {
    if (Math.abs(actual - expected) > 1)
      faults.push(
        `${name(element)} ${label} ${px(actual)}px vs ${px(expected)}px at ${name(other)}`,
      )
  }
  const hasSideNeighbor = (column, selector = '*') => {
    const bounds = box(column)
    return Array.from(column.parentElement.children).some((sibling) => {
      if (
        sibling === column ||
        !sibling.matches(selector) ||
        !visible(sibling) ||
        ['absolute', 'fixed'].includes(style(sibling).position)
      )
        return false
      const neighbor = box(sibling)
      return (
        Math.min(neighbor.bottom, bounds.bottom) - Math.max(neighbor.top, bounds.top) > 1 &&
        (neighbor.right <= bounds.left + 1 || neighbor.left >= bounds.right - 1)
      )
    })
  }
  const sharesRow = (element, outer) => {
    for (let column = element; column !== outer; column = column.parentElement)
      if (hasSideNeighbor(column)) return true
    return false
  }
  const groups = new Map()
  for (const element of all(card)) {
    const parent = element.parentElement
    const wrapped =
      parent.parentElement?.children.length > 1 &&
      Array.from(parent.parentElement.children).every((child) =>
        child.querySelector(':scope > ' + card),
      )
    const group =
      element.closest('[data-layout-group]') || (wrapped ? parent.parentElement : parent)
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(element)
  }
  const column = (element) => {
    const inner = element.querySelector(
      ':scope > [data-layout-column], :scope > [data-slot=card-content]',
    )
    if (inner) return content(inner)
    if (element.matches('[data-layout-card]')) {
      const first = Array.from(element.children).slice(1).find(visible)
      if (first && !first.matches(list)) return box(first)
    }
    return content(element)
  }
  for (const [group, cards] of groups) {
    const first = cards[0]
    if (cards.length === 1) {
      const parent = first.parentElement
      const outer = parent.closest(frame)
      if (innerWidth >= 1920 && outer && listCards.has(first) && !sharesRow(first, outer))
        checkWidth(first, box(first), outer)
      continue
    }
    const reference = style(first)
    for (const [index, element] of cards.entries()) {
      if (!index) continue
      const css = style(element)
      for (const property of [
        'borderTop',
        'borderRight',
        'borderBottom',
        'borderLeft',
        'borderRadius',
        'backgroundColor',
        'backgroundImage',
      ]) {
        if (css[property] !== reference[property])
          faults.push(
            `${name(element)} ${property} ${css[property]} vs ${reference[property]} at ${name(first)}`,
          )
      }
      const current = box(element)
      const previous = cards
        .slice(0, index)
        .reverse()
        .find((other) => {
          const rect = box(other)
          return rect.bottom > current.top + 1 && rect.top < current.bottom - 1
        })
      if (previous) {
        compare(element, previous, 'top', current.top, box(previous).top)
        compare(element, previous, 'bottom', current.bottom, box(previous).bottom)
        compare(
          element,
          previous,
          'content left inset',
          column(element).left - current.left,
          column(previous).left - box(previous).left,
        )
        compare(
          element,
          previous,
          'content right inset',
          current.right - column(element).right,
          box(previous).right - column(previous).right,
        )
      }
      const above =
        cards
          .slice(0, index)
          .reverse()
          .find((other) => {
            const rect = box(other)
            return rect.right > current.left + 1 && rect.left < current.right - 1
          }) ?? (previous ? undefined : first)
      if (above) {
        for (const edge of ['left', 'right']) {
          compare(element, above, edge, current[edge], box(above)[edge])
          compare(element, above, 'content ' + edge, column(element)[edge], column(above)[edge])
        }
      }
    }
    checkWidth(group, {
      left: Math.min(...cards.map((el) => box(el).left)),
      right: Math.max(...cards.map((el) => box(el).right)),
    })
  }

  function checkWidth(element, bounds, outer) {
    if (innerWidth < 1920 || element.closest(widthExemption)) return
    outer ??= element.matches(list)
      ? element.closest('[data-slot=card-content], ' + card + ', ' + frame)
      : element.closest(frame)
    if (!outer) return
    const room = outer.matches(card) ? column(outer) : content(outer)
    for (const edge of ['left', 'right'])
      compare(element, outer, 'frame ' + edge, bounds[edge], room[edge])
  }
  for (const element of lists) checkWidth(element, box(element))

  const pageFrame =
    '[data-layout-frame=full], [data-layout-frame=split], [data-layout-frame=settings], [data-layout-frame=reading]'
  const pageLimit = (kind) => (kind === 'settings' ? 880 : 1280)
  const checkPageWidth = (element, room, kind) => {
    const bounds = box(element)
    const limit = pageLimit(kind)
    const width = Math.max(bounds.width, element.scrollWidth)
    if (kind !== 'reading' && width > limit + 1)
      faults.push(`${name(element)} ${kind} frame ${px(width)}px exceeds ${limit}px`)
    const available = content(room)
    compare(
      element,
      room,
      'page center',
      (bounds.left + bounds.right) / 2,
      (available.left + available.right) / 2,
    )
  }
  const pageRoom = (element) => {
    const parent = element.parentElement
    if (parent.closest(pageFrame)) return parent
    const main = parent.closest('main')
    if (!main) return parent
    for (let column = parent; column !== main; column = column.parentElement)
      if (hasSideNeighbor(column, 'nav, [role=navigation]')) return column
    return main
  }
  if (innerWidth >= 1920) {
    const route = location.pathname.split('/').filter(Boolean).at(-1)
    const pageKind = route === 'settings' || route === 'account' ? 'settings' : 'full'
    const accountPage = '[data-ui-account-page]'
    for (const element of all(pageFrame)) {
      const frameKind = element.getAttribute('data-layout-frame')
      const kind =
        frameKind !== 'reading' && (pageKind === 'settings' || element.closest(accountPage))
          ? 'settings'
          : frameKind
      checkPageWidth(element, pageRoom(element), kind)
    }
    for (const main of all('main').filter((element) => !element.querySelector('main'))) {
      const room = content(main)
      const kind = main.matches(accountPage) ? 'settings' : pageKind
      const limit = pageLimit(kind)
      const visit = (element) => {
        if (element.matches(pageFrame) || element.matches(widthExemption)) return
        const hasFrames = element.querySelector(pageFrame + ', ' + accountPage)
        if (hasFrames && box(element).width > limit + 1) {
          for (const child of Array.from(element.children).filter(visible)) visit(child)
        } else {
          checkPageWidth(element, main, element.closest(accountPage) ? 'settings' : kind)
        }
      }
      if (room.right - room.left > limit + 1 || main.querySelector(accountPage)) {
        for (const child of Array.from(main.children).filter(visible)) visit(child)
      } else if (!main.matches('[data-slot=sidebar-inset]') && !main.closest('main')) {
        checkPageWidth(main, main.parentElement, kind)
      }
    }
  }

  for (const nav of all('[data-layout-settings-tabs], [data-layout-frame=settings] nav')) {
    if (!nav.matches('[data-layout-settings-tabs]') && nav.closest('[data-layout-frame=content]'))
      continue
    const settings = nav.closest('[data-layout-frame=settings]') ?? nav.parentElement
    const panel = Array.from(
      settings.querySelectorAll(
        '[data-layout-frame=content], [data-layout-settings-panel], ' + card,
      ),
    ).find((element) => !nav.contains(element) && visible(element))
    if (panel && box(nav).bottom > box(panel).top + 1)
      faults.push(`${name(nav)} settings tabs must be above ${name(panel)}`)
  }

  // Only account and settings cards: lists elsewhere may indent their tiles on purpose.
  const mark = '[data-layout-mark]'
  const tiles = new Map()
  for (const tile of document.querySelectorAll('[data-layout-frame=settings] ' + mark)) {
    const panel = tile.closest(card)
    if (!panel || !tile.checkVisibility({ visibilityProperty: true })) continue
    let line = tile
    while (line.parentElement !== panel && line.parentElement.querySelectorAll(mark).length === 1)
      line = line.parentElement
    const rect = box(line)
    const lines = tiles.get(line.parentElement) ?? []
    const above = lines.findLast(
      (other) =>
        other.rect.bottom <= rect.top + 1 &&
        other.rect.right > rect.left + 1 &&
        other.rect.left < rect.right - 1,
    )
    if (above) compare(tile, above.tile, 'tile left', box(tile).left, box(above.tile).left)
    tiles.set(line.parentElement, [...lines, { tile, rect }])
  }

  const controls = all(action)
  if (innerWidth >= 1920) {
    for (const row of all('[data-layout-settings-row]')) {
      const panel = row.closest(card)
      if (!panel) continue
      const label = row.querySelector('[data-layout-label]')
      const outputs = Array.from(row.querySelectorAll('output[for]')).filter(
        (output) =>
          visible(output) &&
          Array.from(output.htmlFor).some((id) =>
            controls.some(
              (control) =>
                control.id === id && control.matches('input[type=range]') && row.contains(control),
            ),
          ),
      )
      const trailing = [...controls, ...outputs]
        .filter(
          (element) =>
            element.closest('[data-layout-settings-row]') === row &&
            !label?.contains(element) &&
            !['absolute', 'fixed'].includes(style(element).position),
        )
        .sort((a, b) => box(b).right - box(a).right)[0]
      if (trailing)
        compare(
          trailing,
          panel,
          'settings control right edge',
          box(trailing).right,
          column(panel).right,
        )
    }
  }
  for (const element of controls) {
    const rect = box(element)
    const field = element.matches(
      'select, textarea, [role=combobox], input:not([type]), input:is([type=text],[type=file],[type=email],[type=search],[type=tel],[type=password],[type=url],[type=number])',
    )
    if (field && rect.width > 720 && !element.getAttribute('data-layout-wide')?.trim())
      faults.push(`${name(element)} field ${px(rect.width)}px exceeds 720px`)
    const container = element.parentElement
    if (['absolute', 'fixed'].includes(style(element).position)) continue
    const settingsSwitch =
      element.matches('[role=switch]') &&
      element.closest('[data-layout-settings-row], [data-layout-frame=settings]')
    const settingsCard = settingsSwitch && element.closest(card)
    const gapLimit = settingsCard ? box(settingsCard).width : 800
    const label =
      element.labels?.[0] ||
      (settingsCard &&
        element
          .getAttribute('aria-labelledby')
          ?.trim()
          .split(/\s+/)
          .map((id) => document.getElementById(id))
          .find((target) => target && visible(target))) ||
      element.closest('[data-layout-settings-row]')?.querySelector('[data-layout-label]') ||
      container.querySelector(
        ':scope > label, :scope > [data-layout-label], :scope > span, :scope > p, :scope > div, :scope > strong',
      ) ||
      container
    if (label.closest(action) && label !== container) continue
    const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest(action) || !visible(node.parentElement)) continue
      if (!node.textContent.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      const text = range.getBoundingClientRect()
      if (!settingsCard && (text.top >= rect.bottom || text.bottom <= rect.top)) continue
      const gap = Math.max(rect.left - text.right, text.left - rect.right)
      if (gap > gapLimit)
        faults.push(
          `${name(element)} label gap ${px(gap)}px exceeds ${px(gapLimit)}px at ${name(label)}`,
        )
    }
  }

  const scopes = new Map()
  for (const element of all('[data-layout-control]')) {
    const scope = element.closest('[data-layout-example]') || document.body
    if (!scopes.has(scope)) scopes.set(scope, new Map())
    const kinds = scopes.get(scope)
    for (const kind of element.getAttribute('data-layout-control').split(/\s+/)) {
      if (!kinds.has(kind)) kinds.set(kind, [])
      kinds.get(kind).push(element)
    }
  }
  for (const kinds of scopes.values()) {
    for (const [kind, elements] of kinds) {
      if (elements.length > 1)
        faults.push(
          `${elements.length} ${kind} controls (maximum 1) ${elements.map(name).join(', ')}`,
        )
    }
  }

  const records = new Map()
  const rows = new Map()
  for (const element of all(row)) {
    if (
      element.closest('nav, footer, thead') ||
      (element.matches('tr') && !element.querySelector('td, th[scope=row]'))
    )
      continue
    const items = controls.filter(
      (control) =>
        element.contains(control) &&
        control.closest(row) === element &&
        !control.parentElement.closest(action),
    )
    const key = element.getAttribute('data-layout-record')?.trim()
    const link = items.length === 1 && items[0].matches('a[href]') ? items[0] : null
    const target =
      link && !link.hash && link.pathname !== location.pathname && link.origin === location.origin
        ? link.href
        : null
    const record = key ? 'key:' + key : target
    if (record) {
      if (records.has(record))
        faults.push(`${name(element)} duplicate record (2) at ${name(records.get(record))}`)
      else records.set(record, element)
    }
    if (element.querySelector(':scope > [data-layout-settings-row]')) continue
    const group =
      element.closest('[data-layout-rows]') || element.closest(list) || element.parentElement
    if (!rows.has(group)) rows.set(group, [])
    const kinds = items
      .map(
        (control) =>
          control.getAttribute('role') || (control.matches('a') ? 'link' : control.localName),
      )
      .join(', ')
    if (kinds) rows.get(group).push({ element, kinds })
  }
  const neighbors = new Map()
  for (const [group, entries] of rows) {
    const parent = group.parentElement
    const previous = neighbors.get(parent)
    const reference =
      previous?.group.nextElementSibling === group &&
      group.matches(list) &&
      previous.group.matches(list)
        ? previous.reference
        : entries[0]
    if (!reference) continue
    neighbors.set(parent, { group, reference })
    for (const { element, kinds } of entries) {
      if (kinds !== reference.kinds)
        faults.push(
          `${name(element)} controls ${kinds} vs ${reference.kinds} at ${name(reference.element)}`,
        )
    }
  }

  const root = document.documentElement
  if (root.scrollWidth > root.clientWidth)
    faults.push(`html scroll width ${root.scrollWidth}px exceeds ${root.clientWidth}px`)
  const parts = []
  function addPart(element, rect) {
    let { left, right, top, bottom } = rect
    for (
      let parent = element.parentElement;
      parent && parent !== root;
      parent = parent.parentElement
    ) {
      const css = style(parent)
      const bounds = box(parent)
      if (css.overflowX !== 'visible') {
        left = Math.max(left, bounds.left)
        right = Math.min(right, bounds.right)
      }
      if (css.overflowY !== 'visible') {
        top = Math.max(top, bounds.top)
        bottom = Math.min(bottom, bounds.bottom)
      }
    }
    if (right - left > 1 && bottom - top > 1)
      parts.push({ element, rect: { left, right, top, bottom } })
  }
  for (const element of all('body *')) {
    const css = style(element)
    if (
      css.overflowX === 'clip' ||
      css.overflowX === 'hidden' ||
      css.overflowY === 'hidden' ||
      css.overflowY === 'clip'
    ) {
      for (const axis of ['Width', 'Height']) {
        const overflow = axis === 'Width' ? css.overflowX : css.overflowY
        if (
          ['hidden', 'clip'].includes(overflow) &&
          element['scroll' + axis] > element['client' + axis] + 1 &&
          css.textOverflow !== 'ellipsis' &&
          !element.matches(
            'input, textarea, [data-slot=carousel-content], [data-slot=message-scroller]',
          )
        )
          faults.push(
            `${name(element)} clipped ${axis} ${element['scroll' + axis]}px in ${element['client' + axis]}px`,
          )
      }
    }
    if (element.matches(action + ', img, ' + card)) addPart(element, box(element))
    if (element.closest('svg, select, ' + action)) continue
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const rect of range.getClientRects()) if (rect.width > 1) addPart(element, rect)
    }
  }
  function permalink(panel, link) {
    return (
      panel.matches(card) &&
      link.matches('a[href]') &&
      panel.parentElement === link.parentElement &&
      link.hash &&
      link.hash === '#' + panel.parentElement.id &&
      link.origin === location.origin &&
      link.pathname === location.pathname
    )
  }
  parts.sort((a, b) => a.rect.top - b.rect.top)
  for (const [index, a] of parts.entries()) {
    for (let i = index + 1; i < parts.length && parts[i].rect.top < a.rect.bottom - 1; i++) {
      const b = parts[i]
      const width = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left)
      const height = Math.min(a.rect.bottom, b.rect.bottom) - b.rect.top
      if (permalink(a.element, b.element) || permalink(b.element, a.element)) continue
      if (
        a.element.parentElement === b.element.parentElement &&
        a.element.parentElement.querySelector(':scope > [data-slot=increment]') &&
        a.element.parentElement.querySelector(':scope > [data-slot=decrement]')
      )
        continue
      if (
        a.element.closest('[data-slot=sidebar-menu-item]') &&
        a.element.closest('[data-slot=sidebar-menu-item]') ===
          b.element.closest('[data-slot=sidebar-menu-item]') &&
        b.element.matches('[data-slot=sidebar-menu-badge]')
      )
        continue
      if (
        width <= 1 ||
        height <= 1 ||
        a.element.contains(b.element) ||
        b.element.contains(a.element)
      )
        continue
      faults.push(
        `${name(a.element)} overlaps ${name(b.element)} by ${px(width)} × ${px(height)}px`,
      )
    }
  }
  return faults
}

/** Check the current page after its signed-in content has loaded. */
export async function checkAccountPlacement(page) {
  const misplaced = await page.evaluate(() =>
    Array.from(document.querySelectorAll('[data-ui-account-part]'))
      .filter((element) => !element.closest('[data-ui-account-page], [data-ui-account-panel]'))
      .map((element) => element.getAttribute('data-ui-account-part')),
  )
  if (misplaced.length) {
    throw new Error(`${page.url()}: account parts outside Your account: ${misplaced.join(', ')}`)
  }
}
