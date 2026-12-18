<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { HTMLAttributes } from 'vue'

// The upstream spinner announces a fixed English word. This wrapper takes the word as a prop.
defineProps<{
  /** The accessible name of the spinner, for example "Loading". */
  label: string
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <UiSpinner :aria-label="label" :class="$props.class" />
</template>
