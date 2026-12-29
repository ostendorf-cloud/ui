// SPDX-License-Identifier: Apache-2.0
import type { LocationQuery } from 'vue-router'
import english from './en-US.json'
import german from './de-DE.json'

export type SettingsLabels = typeof english
export const settingsLabels = { 'en-US': english, 'de-DE': german } satisfies Record<
  string,
  SettingsLabels
>

export interface SettingsGroup {
  id: string
  label: string
  cards: readonly string[]
}

export function settingsLink(
  route: { path: string; query: LocationQuery },
  groupId: string,
  cardId?: string,
) {
  return {
    path: route.path,
    query: { ...route.query, tab: groupId },
    hash: cardId ? '#' + cardId : '',
  }
}

function rank(id: string) {
  switch (id) {
    case 'general':
      return 0
    case 'ai':
      return 2
    case 'data':
      return 3
    default:
      return 1
  }
}

export function orderedGroups(groups: readonly SettingsGroup[]) {
  return groups
    .filter((group) => group.cards.length)
    .sort((a, b) => rank(a.id) - rank(b.id))
    .map((group) => {
      const order =
        group.id === 'general'
          ? ['account', 'appearance', 'notifications']
          : group.id === 'data'
            ? ['export', 'delete']
            : []
      const position = (id: string) =>
        id === 'delete' && group.id !== 'data'
          ? order.length + 1
          : order.includes(id)
            ? order.indexOf(id)
            : order.length
      return { ...group, cards: [...group.cards].sort((a, b) => position(a) - position(b)) }
    })
}

export function resolveSettings(groups: readonly SettingsGroup[], hash: string, tab: unknown) {
  const card = hash.slice(1)
  const target = groups.find((group) => group.cards.includes(card))
  return {
    group: (target ?? groups.find((group) => group.id === tab) ?? groups[0])?.id,
    card: target ? card : undefined,
  }
}
