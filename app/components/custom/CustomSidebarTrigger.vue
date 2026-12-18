<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { PanelLeft } from '@lucide/vue'
import { useSidebar } from '#ui/components/ui/sidebar'

// The upstream sidebar trigger has a fixed English label. This wrapper takes it from a prop.
defineProps<{
  /** The accessible name of the button, for example "Toggle the sidebar". */
  label: string
  class?: HTMLAttributes['class']
}>()

const { toggleSidebar } = useSidebar()
</script>

<template>
  <UiButton
    data-sidebar="trigger"
    data-slot="sidebar-trigger"
    variant="ghost"
    size="icon-sm"
    :aria-label="label"
    :class="$props.class"
    @click="toggleSidebar"
  >
    <PanelLeft />
  </UiButton>
</template>
