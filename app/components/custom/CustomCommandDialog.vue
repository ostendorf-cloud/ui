<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { DialogRootEmits, DialogRootProps } from 'reka-ui'
import { useForwardPropsEmits } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'

// The upstream command dialog has a fixed English title, a fixed English description and a close
// button with a fixed English label, and it has no switch for them. This wrapper builds the same
// dialog from the upstream parts and the own dialog content, so every text comes from a prop.
const props = defineProps<
  DialogRootProps & {
    /** The hidden title of the dialog, for example "Command palette". */
    title: string
    /** The hidden description of the dialog. */
    description: string
    /** The accessible name of the close button, for example "Close". */
    closeLabel: string
  }
>()
const emits = defineEmits<DialogRootEmits>()

const forwarded = useForwardPropsEmits(
  reactiveOmit(props, 'title', 'description', 'closeLabel'),
  emits,
)
</script>

<template>
  <UiDialog v-slot="slotProps" v-bind="forwarded">
    <CustomDialogContent :close-label="closeLabel" class="overflow-hidden p-0">
      <UiDialogHeader class="sr-only">
        <UiDialogTitle>{{ title }}</UiDialogTitle>
        <UiDialogDescription>{{ description }}</UiDialogDescription>
      </UiDialogHeader>
      <UiCommand>
        <slot v-bind="slotProps" />
      </UiCommand>
    </CustomDialogContent>
  </UiDialog>
</template>
