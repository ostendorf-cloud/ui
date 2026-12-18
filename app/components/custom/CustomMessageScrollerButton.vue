<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ArrowDown } from '@lucide/vue'

// The upstream button has a fixed English hidden label. The props of the button, such as
// `direction`, pass through to it.
defineProps<{
  /** The accessible name of the button, for example "Scroll to the end". */
  label: string
}>()
</script>

<template>
  <UiMessageScrollerButton>
    <ArrowDown />
    <span class="sr-only">{{ label }}</span>
  </UiMessageScrollerButton>
</template>
