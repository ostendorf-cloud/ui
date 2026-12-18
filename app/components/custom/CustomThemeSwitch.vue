<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'

// Light, dark or system. The choice is kept by @nuxtjs/color-mode and stored by it.
// The component holds no text: every label comes from the caller.
const props = defineProps<{
  /** The accessible name of the whole group, for example "Theme". */
  label: string
  /** The name of the light choice. */
  lightLabel: string
  /** The name of the dark choice. */
  darkLabel: string
  /** The name of the choice that follows the system. */
  systemLabel: string
}>()

const colorMode = useColorMode()

const options = computed(() => [
  { value: 'light', label: props.lightLabel, icon: Sun },
  { value: 'dark', label: props.darkLabel, icon: Moon },
  { value: 'system', label: props.systemLabel, icon: Monitor },
])

function choose(value: unknown) {
  // A single toggle group reports an empty value when the active item is pressed again.
  if (typeof value === 'string' && value !== '') colorMode.preference = value
}
</script>

<template>
  <UiToggleGroup
    type="single"
    variant="outline"
    size="sm"
    :aria-label="label"
    :model-value="colorMode.preference"
    @update:model-value="choose"
  >
    <UiToggleGroupItem
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      :aria-label="option.label"
      :title="option.label"
    >
      <component :is="option.icon" />
    </UiToggleGroupItem>
  </UiToggleGroup>
</template>
