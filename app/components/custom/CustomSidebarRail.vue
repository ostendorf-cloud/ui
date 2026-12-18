<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// The upstream rail has a fixed English name and title.
defineProps<{
  /** The accessible name and the title of the rail, for example "Toggle the sidebar". */
  label: string
}>()
</script>

<template>
  <UiSidebarRail :aria-label="label" :title="label" />
</template>
