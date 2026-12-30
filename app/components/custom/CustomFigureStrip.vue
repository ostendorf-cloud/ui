<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{
  figures: readonly { label: string; value: string; detail?: string; tone?: 'income' }[]
}>()
</script>

<template>
  <dl
    v-if="figures.length"
    class="grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 sm:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]"
  >
    <div
      v-for="figure in figures.slice(0, 4)"
      :key="figure.label"
      class="min-w-0 [overflow-wrap:anywhere]"
    >
      <dt class="text-sm text-muted-foreground">{{ figure.label }}</dt>
      <dd
        :class="{ 'text-success': figure.tone === 'income' }"
        class="text-xl font-semibold tabular-nums"
      >
        {{ figure.value }}
      </dd>
      <dd v-if="figure.detail" class="text-sm text-muted-foreground">{{ figure.detail }}</dd>
    </div>
  </dl>
</template>
