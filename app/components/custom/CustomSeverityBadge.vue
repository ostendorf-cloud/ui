<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from 'cn'

// The upstream badge has no severity variants and its files are tracked as upstream, so this wrapper
// sets the colors from the severity tokens. The label comes from the default slot.
type Severity = 'critical' | 'high' | 'medium' | 'low' | 'none'

defineProps<{
  severity: Severity
  class?: HTMLAttributes['class']
}>()

// Every class is written out, so that Tailwind finds each one in the source.
const classes: Record<Severity, string> = {
  critical: 'bg-severity-critical text-severity-critical-foreground',
  high: 'bg-severity-high text-severity-high-foreground',
  medium: 'bg-severity-medium text-severity-medium-foreground',
  low: 'bg-severity-low text-severity-low-foreground',
  none: 'bg-severity-none text-severity-none-foreground',
}
</script>

<template>
  <UiBadge
    :data-severity="severity"
    :class="cn('border-transparent', classes[severity], $props.class)"
  >
    <slot />
  </UiBadge>
</template>
