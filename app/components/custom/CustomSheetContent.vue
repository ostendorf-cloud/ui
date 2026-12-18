<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { useForwardPropsEmits } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'

// The upstream sheet content draws a close button with a fixed English label and has no switch
// for it. This wrapper hides that button, the way the upstream sidebar does, and draws its own
// with the label from a prop.
const props = withDefaults(
  defineProps<
    DialogContentProps & {
      /** The accessible name of the close button, for example "Close". */
      closeLabel: string
      side?: 'top' | 'right' | 'bottom' | 'left'
      class?: HTMLAttributes['class']
    }
  >(),
  { side: 'right', class: undefined },
)
const emits = defineEmits<DialogContentEmits>()

const forwarded = useForwardPropsEmits(reactiveOmit(props, 'class', 'closeLabel'), emits)
</script>

<template>
  <UiSheetContent v-bind="forwarded" :class="cn('[&>button]:hidden', props.class)">
    <slot />
    <div class="contents"><CustomDialogClose :label="closeLabel" /></div>
  </UiSheetContent>
</template>
