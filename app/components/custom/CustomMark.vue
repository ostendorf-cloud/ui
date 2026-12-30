<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
const props = defineProps<{
  colorKey: string
  initials?: string
  logo?: string
  tone?: 'blue' | 'teal' | 'violet' | 'amber'
}>()

const tones = {
  blue: 'bg-mark-blue text-mark-foreground',
  teal: 'bg-mark-teal text-mark-foreground',
  violet: 'bg-mark-violet text-mark-foreground',
  amber: 'bg-mark-amber text-mark-foreground',
} as const
const palette = Object.values(tones)
const color = computed(() => {
  if (props.tone) return tones[props.tone]
  let hash = 0
  for (const character of props.colorKey) hash = Math.imul(hash, 31) + character.codePointAt(0)!
  return palette[(hash >>> 0) % palette.length]
})
</script>

<template>
  <span
    aria-hidden="true"
    class="inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg text-sm font-semibold"
    :class="color"
  >
    <img v-if="logo" :src="logo" alt="" class="size-full object-contain" />
    <slot v-else>{{ initials }}</slot>
  </span>
</template>
