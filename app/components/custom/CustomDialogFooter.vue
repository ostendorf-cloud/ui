<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { DialogClose } from 'reka-ui'

// The upstream dialog footer has an optional close button with a fixed English label.
// This wrapper draws its own button when `closeLabel` is set.
withDefaults(
  defineProps<{
    /** The text of the close button. Without it the footer has no close button. */
    closeLabel?: string
    class?: HTMLAttributes['class']
  }>(),
  { closeLabel: undefined, class: undefined },
)
</script>

<template>
  <UiDialogFooter :class="$props.class">
    <DialogClose v-if="closeLabel" as-child>
      <UiButton variant="outline">{{ closeLabel }}</UiButton>
    </DialogClose>
    <slot />
  </UiDialogFooter>
</template>
