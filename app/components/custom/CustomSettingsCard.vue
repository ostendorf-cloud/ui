<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>
<template>
  <UiCard class="min-w-0 gap-4 py-5">
    <UiCardHeader class="px-5" :class="{ 'pr-16': !$slots.action }"
      ><h2 class="text-lg font-semibold">{{ title }}</h2>
      <UiCardDescription v-if="description">{{ description }}</UiCardDescription>
      <UiCardAction v-if="$slots.action"><slot name="action" /></UiCardAction
    ></UiCardHeader>
    <UiCardContent class="min-w-0 space-y-4 px-5"><slot /></UiCardContent>
  </UiCard>
</template>
