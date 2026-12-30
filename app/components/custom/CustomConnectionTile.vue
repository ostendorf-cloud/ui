<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{ title: string; state: string; lastSync?: string }>()
defineEmits<{ open: [] }>()
</script>

<template>
  <button
    type="button"
    class="flex min-w-0 items-center gap-3 rounded-lg border bg-card p-4 text-left hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    @click="$emit('open')"
  >
    <slot name="mark" />
    <span class="min-w-0 [overflow-wrap:anywhere]">
      <span class="block font-semibold">{{ title }}</span>
      <span class="block text-sm">{{ state }}</span>
      <span v-if="lastSync" class="block text-sm text-muted-foreground">{{ lastSync }}</span>
    </span>
  </button>
</template>
