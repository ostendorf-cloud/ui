<script setup lang="ts">
import type { DialogRootEmits, DialogRootProps } from 'reka-ui'
import { useForwardPropsEmits } from 'reka-ui'
import { reactiveOmit } from '@vueuse/core'

// The upstream command dialog has a fixed English title and description for screen readers.
const props = defineProps<
  DialogRootProps & {
    /** The hidden title of the dialog, for example "Command palette". */
    title: string
    /** The hidden description of the dialog. */
    description: string
  }
>()
const emits = defineEmits<DialogRootEmits>()

const forwarded = useForwardPropsEmits(reactiveOmit(props, 'title', 'description'), emits)
</script>

<template>
  <UiCommandDialog v-bind="forwarded" :title="title" :description="description">
    <template #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
  </UiCommandDialog>
</template>
