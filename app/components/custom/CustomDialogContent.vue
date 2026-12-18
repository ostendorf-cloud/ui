<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { useForwardPropsEmits } from 'reka-ui'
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
    <CustomDialogClose :label="closeLabel" />
  </UiDialogContent>
</template>
