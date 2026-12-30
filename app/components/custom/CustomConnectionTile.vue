<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ChevronRight, CircleCheck, Clock } from '@lucide/vue'
defineOptions({ inheritAttrs: false })
defineProps<{
  title: string
  access?: string
  accounts?: string
  state: string
  lastSync?: string
  tone?: 'success' | 'destructive'
  action?: string
}>()
defineEmits<{ open: []; action: [] }>()
</script>

<template>
  <div
    class="relative flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-5 text-sm [overflow-wrap:anywhere] has-[button:hover]:bg-accent"
  >
    <div class="flex items-center gap-3">
      <slot name="mark" />
      <div class="min-w-0">
        <button
          v-bind="$attrs"
          type="button"
          class="text-left text-base font-semibold outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
          @click="$emit('open')"
        >
          {{ title }}
        </button>
        <p v-if="access" class="text-muted-foreground">{{ access }}</p>
      </div>
    </div>
    <div v-if="accounts || lastSync">
      <p v-if="accounts">{{ accounts }}</p>
      <p v-if="lastSync" class="text-muted-foreground">{{ lastSync }}</p>
    </div>
    <div class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3">
      <span
        class="flex items-center gap-2"
        :class="{ 'text-success': tone === 'success', 'text-destructive': tone === 'destructive' }"
      >
        <CircleCheck v-if="tone === 'success'" aria-hidden="true" class="size-4 shrink-0" />
        <Clock v-if="tone === 'destructive'" aria-hidden="true" class="size-4 shrink-0" />
        {{ state }}
      </span>
      <UiButton v-if="action" type="button" class="relative" @click="$emit('action')">{{
        action
      }}</UiButton>
      <ChevronRight v-else aria-hidden="true" class="size-4 text-muted-foreground" />
    </div>
  </div>
</template>
