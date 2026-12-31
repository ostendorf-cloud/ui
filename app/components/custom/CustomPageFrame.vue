<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{ kind: 'full' | 'split' | 'settings' | 'reading' }>()
</script>

<template>
  <div
    :data-layout-frame="kind"
    :data-layout-reading="kind === 'reading' ? '' : undefined"
    class="@container/page-frame mx-auto w-full min-w-0 [overflow-wrap:anywhere]"
    :class="{ 'max-w-prose': kind === 'reading' }"
  >
    <div v-if="$slots.header" class="mb-6"><slot name="header" /></div>
    <div
      class="grid min-w-0 grid-cols-1 items-start gap-6"
      :class="{
        '@xl/page-frame:grid-cols-[minmax(0,12.5rem)_minmax(0,1fr)]':
          kind === 'settings' && $slots.aside,
        '@3xl/page-frame:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]': kind === 'split' && $slots.aside,
      }"
    >
      <div v-if="kind === 'settings' && $slots.aside" class="min-w-0"><slot name="aside" /></div>
      <div class="min-w-0" :data-layout-frame="kind === 'settings' ? 'content' : undefined">
        <slot />
      </div>
      <div v-if="kind === 'split' && $slots.aside" class="min-w-0"><slot name="aside" /></div>
    </div>
  </div>
</template>
