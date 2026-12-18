<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// The upstream carousel item names its role with a fixed English word.
defineProps<{
  /** The role description read by screen readers, for example "slide". */
  roleDescription: string
}>()
</script>

<template>
  <UiCarouselItem :aria-roledescription="roleDescription"><slot /></UiCarouselItem>
</template>
