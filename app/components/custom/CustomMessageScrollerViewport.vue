<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// The upstream viewport names its region with a fixed English word.
defineProps<{
  /** The accessible name of the scrolling region, for example "Messages". */
  label: string
}>()
</script>

<template>
  <UiMessageScrollerViewport :aria-label="label"><slot /></UiMessageScrollerViewport>
</template>
