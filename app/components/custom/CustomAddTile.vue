<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Plus } from '@lucide/vue'
defineProps<{ title: string; description?: string }>()
defineEmits<{ open: [] }>()
</script>

<template>
  <button
    type="button"
    class="flex min-w-0 items-center gap-3 rounded-lg border border-dashed p-4 text-left hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    @click="$emit('open')"
  >
    <slot name="mark"><Plus aria-hidden="true" class="size-5 shrink-0" /></slot>
    <span class="min-w-0 [overflow-wrap:anywhere]">
      <span class="block font-semibold">{{ title }}</span>
      <span v-if="description" class="block text-sm text-muted-foreground">{{ description }}</span>
    </span>
  </button>
</template>
