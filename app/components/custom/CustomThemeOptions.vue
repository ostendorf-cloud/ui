<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'

const props = defineProps<{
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
  if (typeof value !== 'string' || value === '') return
  colorMode.preference = value
}
</script>
<template>
  <UiDropdownMenuRadioGroup :model-value="colorMode.preference" @update:model-value="choose">
    <UiDropdownMenuRadioItem v-for="option in options" :key="option.value" :value="option.value">
      <component :is="option.icon" />
      {{ option.label }}
    </UiDropdownMenuRadioItem>
  </UiDropdownMenuRadioGroup>
</template>
