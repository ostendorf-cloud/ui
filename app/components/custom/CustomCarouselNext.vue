<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ArrowRight } from '@lucide/vue'

// The upstream button has a fixed English hidden label.
defineProps<{
  /** The accessible name of the button, for example "Next slide". */
  label: string
}>()
</script>

<template>
  <UiCarouselNext>
    <ArrowRight />
    <span class="sr-only">{{ label }}</span>
  </UiCarouselNext>
</template>
