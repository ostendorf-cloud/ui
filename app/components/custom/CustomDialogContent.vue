<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { X } from '@lucide/vue'
import { DialogClose, useForwardPropsEmits } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'

// The upstream dialog content has a close button with a fixed English label.
// This wrapper turns that button off and draws its own with the label from a prop.
const props = defineProps<
  DialogContentProps & {
    /** The accessible name of the close button, for example "Close". */
    closeLabel: string
    class?: HTMLAttributes['class']
  }
>()
const emits = defineEmits<DialogContentEmits>()

const forwarded = useForwardPropsEmits(reactiveOmit(props, 'class', 'closeLabel'), emits)
</script>

<template>
  <UiDialogContent v-bind="forwarded" :class="props.class" :show-close-button="false">
    <slot />
    <DialogClose
      data-slot="dialog-close"
      :aria-label="closeLabel"
      class="absolute top-4 right-4 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
    >
      <X class="size-4" />
    </DialogClose>
  </UiDialogContent>
</template>
