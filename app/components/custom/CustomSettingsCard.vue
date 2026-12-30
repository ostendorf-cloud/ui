<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>
<template>
  <UiCard class="@4xl/page-frame:grid @4xl/page-frame:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
    <UiCardHeader class="pr-16"
      ><h2 class="text-lg font-semibold">{{ title }}</h2>
      <UiCardDescription v-if="description">{{ description }}</UiCardDescription></UiCardHeader
    >
    <UiCardContent class="min-w-0 space-y-4 @4xl/page-frame:max-w-3xl @4xl/page-frame:pr-16"
      ><slot
    /></UiCardContent>
  </UiCard>
</template>
