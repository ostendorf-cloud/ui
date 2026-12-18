<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { useForwardPropsEmits } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'

// The upstream dialog with scrolling content draws a close button with a fixed English label and
// has no switch for it. This wrapper hides that button, the way the upstream sidebar does for its
// sheet, and draws its own with the label from a prop.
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
  <UiDialogScrollContent v-bind="forwarded" :class="cn('[&>button]:hidden', props.class)">
    <slot />
    <div class="contents"><CustomDialogClose :label="closeLabel" /></div>
  </UiDialogScrollContent>
</template>
