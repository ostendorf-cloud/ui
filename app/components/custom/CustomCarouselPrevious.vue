<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'

// The upstream button has a fixed English hidden label.
defineProps<{
  /** The accessible name of the button, for example "Previous slide". */
  label: string
}>()
</script>

<template>
  <UiCarouselPrevious>
    <ArrowLeft />
    <span class="sr-only">{{ label }}</span>
  </UiCarouselPrevious>
</template>
