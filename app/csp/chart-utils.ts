// SPDX-License-Identifier: Apache-2.0

// Replacement for ui/chart/utils.ts, swapped in by plugin.ts. Based on shadcn-vue (MIT). The original
// returns the markup as a string, and the policy drops a style attribute that is parsed from a string.
// This one returns the rendered element, which unovis takes as a template result as well. The declared
// types come from the original, so the return type there still says string.
import { isClient } from '@vueuse/core'
import { useId } from 'reka-ui'
import { h, render, type Component } from 'vue'
import type { ChartConfig } from '#ui/components/ui/chart'

const cache = new Map<string, HTMLDivElement>()

// Convert object to a consistent string key
function serializeKey(key: object): string {
  return JSON.stringify(key, Object.keys(key).sort())
}

export function componentToString(config: ChartConfig, component: Component, props?: object) {
  if (!isClient) return

  // This function will be called once during mount lifecycle
  const id = useId()

  // https://unovis.dev/docs/auxiliary/Crosshair#component-props
  return (item: object, x: number | Date) => {
    const data = ('data' in item ? item.data : item) as object
    const serializedKey = `${id}-${serializeKey(data)}`
    const cachedContent = cache.get(serializedKey)
    if (cachedContent) return cachedContent

    const vnode = h(component, { ...props, payload: data, config, x })
    const div = document.createElement('div')
    render(vnode, div)
    cache.set(serializedKey, div)
    return div
  }
}
