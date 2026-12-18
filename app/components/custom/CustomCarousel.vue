<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// The upstream carousel names its role with a fixed English word. Other attributes and the props
// of the carousel pass through to it.
defineProps<{
  /** The role description read by screen readers, for example "carousel". */
  roleDescription: string
}>()
</script>

<template>
  <UiCarousel :aria-roledescription="roleDescription">
    <template #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
  </UiCarousel>
</template>
