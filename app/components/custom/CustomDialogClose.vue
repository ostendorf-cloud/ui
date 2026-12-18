<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { X } from '@lucide/vue'
import { DialogClose } from 'reka-ui'

// A close button for the dialog family. It is a ghost button of the library with an icon.
// The accessible name comes from the caller.
defineProps<{
  /** The accessible name of the button, for example "Close". */
  label: string
}>()
</script>

<template>
  <DialogClose as-child>
    <UiButton
      data-slot="dialog-close"
      variant="ghost"
      size="icon-sm"
      class="absolute top-4 right-4"
      :aria-label="label"
    >
      <X />
    </UiButton>
  </DialogClose>
</template>
