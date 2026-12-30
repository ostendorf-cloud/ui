<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { SlidersHorizontal } from '@lucide/vue'
defineProps<{
  label: string
  groups: readonly {
    key: string
    label: string
    options: readonly { value: string; label: string }[]
  }[]
  selection: Readonly<Record<string, string>>
}>()
const emit = defineEmits<{ select: [key: string, value: string] }>()
function select(key: string, value: unknown) {
  if (typeof value === 'string') emit('select', key, value)
}
</script>

<template>
  <UiDropdownMenu>
    <UiDropdownMenuTrigger as-child>
      <UiButton variant="outline" type="button"
        ><SlidersHorizontal aria-hidden="true" />{{ label }}</UiButton
      >
    </UiDropdownMenuTrigger>
    <UiDropdownMenuContent align="end">
      <template v-for="(group, index) in groups" :key="group.key">
        <UiDropdownMenuSeparator v-if="index" />
        <UiDropdownMenuLabel>{{ group.label }}</UiDropdownMenuLabel>
        <UiDropdownMenuRadioGroup
          :model-value="selection[group.key]"
          @update:model-value="select(group.key, $event)"
        >
          <UiDropdownMenuRadioItem
            v-for="option in group.options"
            :key="option.value"
            :value="option.value"
            >{{ option.label }}</UiDropdownMenuRadioItem
          >
        </UiDropdownMenuRadioGroup>
      </template>
    </UiDropdownMenuContent>
  </UiDropdownMenu>
</template>
