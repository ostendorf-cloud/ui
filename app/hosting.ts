// SPDX-License-Identifier: Apache-2.0
import { computed } from 'vue'

// Both the hosting block and the log retention paragraph give the rented server precedence.
// static-server cannot remove an element because a variable is set. Keep both lists for
// hydration and hide the second item with not-first:hidden when both settings are on.
export function useHosting(props: { selfHosting: string; hetznerHosting?: string }) {
  const rented = computed(() => (props.hetznerHosting ? [props.hetznerHosting] : []))
  const own = computed(() => (props.selfHosting ? [props.selfHosting] : []))
  // Both values in one attribute keep the wrapper while either setting is on.
  const either = computed(() =>
    props.hetznerHosting || props.selfHosting
      ? [`${props.hetznerHosting ?? ''} ${props.selfHosting}`]
      : [],
  )
  return { rented, own, either }
}
