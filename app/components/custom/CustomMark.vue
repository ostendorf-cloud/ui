<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
const props = defineProps<{
  colorKey: string
  initials?: string
  logo?: string
  tone?: 'blue' | 'teal' | 'violet' | 'amber' | 'green' | 'red' | 'slate' | 'indigo' | 'pink'
  /** A tinted tile with a colored icon instead of a solid one. */
  soft?: boolean
}>()

const tones = {
  blue: 'bg-mark-blue text-mark-foreground',
  teal: 'bg-mark-teal text-mark-foreground',
  violet: 'bg-mark-violet text-mark-foreground',
  amber: 'bg-mark-amber text-mark-foreground',
  green: 'bg-mark-green text-mark-foreground',
  red: 'bg-mark-red text-mark-foreground',
  slate: 'bg-mark-slate text-mark-foreground',
  indigo: 'bg-mark-indigo text-mark-foreground',
  pink: 'bg-mark-pink text-mark-foreground',
} as const
const softTones = {
  blue: 'bg-mark-blue-soft text-mark-blue-soft-foreground',
  teal: 'bg-mark-teal-soft text-mark-teal-soft-foreground',
  violet: 'bg-mark-violet-soft text-mark-violet-soft-foreground',
  amber: 'bg-mark-amber-soft text-mark-amber-soft-foreground',
  green: 'bg-mark-green-soft text-mark-green-soft-foreground',
  red: 'bg-mark-red-soft text-mark-red-soft-foreground',
  slate: 'bg-mark-slate-soft text-mark-slate-soft-foreground',
  indigo: 'bg-mark-indigo-soft text-mark-indigo-soft-foreground',
  pink: 'bg-mark-pink-soft text-mark-pink-soft-foreground',
} as const
// Pink is left out of the hashed palette, because another size would recolor existing keys.
const palette = (Object.keys(tones) as (keyof typeof tones)[]).filter((name) => name !== 'pink')
const tone = computed(() => {
  if (props.tone) return props.tone
  let hash = 0
  for (const character of props.colorKey) hash = Math.imul(hash, 31) + character.codePointAt(0)!
  hash ^= hash >>> 16
  hash = Math.imul(hash, 0x45d9f3b)
  hash ^= hash >>> 16
  return palette[(hash >>> 0) % palette.length]!
})
const color = computed(() => (props.soft ? softTones : tones)[tone.value])
</script>

<template>
  <span
    data-layout-mark
    aria-hidden="true"
    class="inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg text-sm font-semibold"
    :class="color"
  >
    <img v-if="logo" :src="logo" alt="" class="size-full object-contain" />
    <slot v-else>{{ initials }}</slot>
  </span>
</template>
