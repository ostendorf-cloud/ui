<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>
<template>
  <UiCard>
    <UiCardHeader class="pr-16"
      ><h2 class="text-lg font-semibold">{{ title }}</h2>
      <UiCardDescription v-if="description">{{ description }}</UiCardDescription></UiCardHeader
    >
    <UiCardContent class="space-y-4"><slot /></UiCardContent>
  </UiCard>
</template>
