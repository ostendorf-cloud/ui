<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
defineOptions({ inheritAttrs: false })
defineProps<{
  title: string
  subtitle?: string
  columns?: readonly { label: string; value: string }[]
  amount?: string
  tone?: 'income'
  state?: string
}>()
defineEmits<{ open: [] }>()
</script>

<template>
  <div
    :class="$attrs.class"
    class="relative col-span-full grid grid-cols-[auto_minmax(0,1fr)_minmax(0,auto)_auto] md:grid-cols-[auto_minmax(0,2fr)_minmax(0,3fr)_minmax(0,1fr)_auto] rounded-lg border bg-card group-[:where(*)]/list:grid-cols-subgrid md:group-[:where(*)]/list:grid-cols-subgrid group-[:where(*)]/list:rounded-none group-[:where(*)]/list:border-0 group-[:where(*)]/list:not-last:border-b items-center gap-y-1 p-3 has-[button:hover]:bg-accent first:rounded-t-lg last:rounded-b-lg"
  >
    <div v-if="$slots.mark" class="row-span-2 mr-3 md:row-span-1"><slot name="mark" /></div>
    <div v-else />
    <div class="min-w-0 [overflow-wrap:anywhere]">
      <button
        v-bind="{ ...$attrs, class: undefined }"
        type="button"
        class="text-left font-semibold outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-ring"
        @click="$emit('open')"
      >
        {{ title }}
      </button>
      <p v-if="subtitle" class="text-sm text-muted-foreground">{{ subtitle }}</p>
    </div>
    <dl
      v-if="columns?.length"
      class="col-span-3 col-start-2 row-start-2 grid auto-cols-fr gap-2 md:mx-4 text-sm text-muted-foreground md:col-span-1 md:col-start-3 md:row-start-1 md:grid-flow-col md:text-card-foreground"
    >
      <div v-for="column in columns" :key="column.label" class="min-w-0 [overflow-wrap:anywhere]">
        <dt class="inline md:sr-only">{{ column.label + ' ' }}</dt>
        <dd class="inline">{{ column.value }}</dd>
      </div>
    </dl>
    <div
      v-if="amount || state"
      class="col-start-3 row-start-1 min-w-0 text-right ml-2 md:col-start-4"
    >
      <p
        v-if="amount"
        :class="{ 'text-success': tone === 'income' }"
        class="font-semibold tabular-nums [overflow-wrap:anywhere]"
      >
        {{ amount }}
      </p>
      <p v-if="state" class="text-sm text-muted-foreground">{{ state }}</p>
    </div>
    <div
      v-if="$slots.decision"
      class="relative col-span-full flex w-fit flex-wrap gap-2 justify-self-end md:col-span-1 md:col-start-5 md:row-start-1 md:ml-3"
    >
      <slot name="decision" />
    </div>
    <ChevronRight
      v-else
      aria-hidden="true"
      class="col-start-4 row-start-1 ml-3 size-4 justify-self-end text-muted-foreground md:col-start-5"
    />
  </div>
</template>
