<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{
  title: string
  subtitle?: string
  columns?: readonly { label: string; value: string }[]
  amount?: string
  state?: string
}>()
defineEmits<{ open: [] }>()
</script>

<template>
  <div
    :class="$attrs.class"
    class="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-lg border bg-card p-3 has-[button:hover]:bg-accent md:grid-cols-[auto_minmax(0,2fr)_minmax(0,3fr)_auto]"
  >
    <div v-if="$slots.mark" class="row-span-2"><slot name="mark" /></div>
    <div v-else />
    <div class="min-w-0 [overflow-wrap:anywhere]">
      <button
        v-bind="{ ...$attrs, class: undefined }"
        type="button"
        class="text-left font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
        @click="$emit('open')"
      >
        {{ title }}
      </button>
      <p v-if="subtitle" class="text-sm text-muted-foreground">{{ subtitle }}</p>
    </div>
    <dl
      v-if="columns?.length"
      class="col-span-2 col-start-2 row-start-2 grid auto-cols-fr gap-2 text-sm text-muted-foreground md:col-span-1 md:col-start-3 md:row-start-1 md:grid-flow-col"
    >
      <div v-for="column in columns" :key="column.label" class="min-w-0 [overflow-wrap:anywhere]">
        <dt class="inline md:sr-only">{{ column.label + ' ' }}</dt>
        <dd class="inline">{{ column.value }}</dd>
      </div>
    </dl>
    <div v-if="amount || state" class="col-start-3 row-start-1 min-w-0 text-right md:col-start-4">
      <p v-if="amount" class="font-medium tabular-nums">{{ amount }}</p>
      <p v-if="state" class="text-sm text-muted-foreground">{{ state }}</p>
    </div>
    <div
      v-if="$slots.decision"
      class="relative col-span-full flex w-fit flex-wrap gap-2 justify-self-end"
    >
      <slot name="decision" />
    </div>
  </div>
</template>
