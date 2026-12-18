<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

// The upstream breadcrumb names its landmark with a fixed English word.
defineProps<{
  /** The accessible name of the navigation landmark, for example "Breadcrumb". */
  label: string
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <UiBreadcrumb :aria-label="label" :class="$props.class">
    <slot />
  </UiBreadcrumb>
</template>
