<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'

// Light, dark or system as one icon button with a menu. The choice is kept by @nuxtjs/color-mode and
// stored at once by the plugin color-mode-storage, which removes the entry for system. The button
// holds all three icons and the stylesheet of the layer shows the one that matches
// `data-theme-preference` on the html element. A script in the head sets that attribute from the
// stored choice before the first paint, so the icon is right at once and the server and the client
// render the same DOM. System is never shown as the resolved light or dark.
// The component holds no text: every label comes from the caller.
const props = defineProps<{
  /** The accessible name and the title of the button, for example "Theme". */
  label: string
  showName?: boolean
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
  <UiDropdownMenu>
    <UiDropdownMenuTrigger as-child>
      <UiButton
        variant="ghost"
        :size="showName ? 'default' : 'icon'"
        :aria-label="label"
        :title="label"
      >
        <Sun class="theme-icon theme-icon-light" />
        <Moon class="theme-icon theme-icon-dark" />
        <Monitor class="theme-icon theme-icon-system" />
        <template v-if="showName"
          ><span
            v-for="option in options"
            :key="option.value"
            :class="'theme-icon theme-icon-' + option.value"
            >{{ option.label }}</span
          ></template
        >
      </UiButton>
    </UiDropdownMenuTrigger>
    <UiDropdownMenuContent align="end" class="min-w-40">
      <UiDropdownMenuRadioGroup :model-value="colorMode.preference" @update:model-value="choose">
        <UiDropdownMenuRadioItem
          v-for="option in options"
          :key="option.value"
          :value="option.value"
        >
          <component :is="option.icon" />
          {{ option.label }}
        </UiDropdownMenuRadioItem>
      </UiDropdownMenuRadioGroup>
    </UiDropdownMenuContent>
  </UiDropdownMenu>
</template>
