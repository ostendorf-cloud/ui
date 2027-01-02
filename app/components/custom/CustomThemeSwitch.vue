<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'
import { accountAppearance } from '#ui/settings/panel'

// Light, dark or system as one icon button with a menu. The choice is kept by @nuxtjs/color-mode and
// stored at once by the plugin color-mode-storage, which removes the entry for system. The button
// holds all three icons and the stylesheet of the layer shows the one that matches
// `data-theme-preference` on the html element. A script in the head sets that attribute from the
// stored choice before the first paint, so the icon is right at once and the server and the client
// render the same DOM. System is never shown as the resolved light or dark.
// The component holds no text: every label comes from the caller.
// In the appearance card of the account page it adds the tile of its row and is always inline.
defineOptions({ inheritAttrs: false })
const props = defineProps<{
  /** The accessible name and the title of the button, for example "Theme". */
  label: string
  showName?: boolean
  inline?: boolean
  /** The name of the light choice. */
  lightLabel: string
  /** The name of the dark choice. */
  darkLabel: string
  /** The name of the choice that follows the system. */
  systemLabel: string
}>()

const inAccount = inject(accountAppearance, false)
const colorMode = useColorMode()

const options = computed(() => [
  { value: 'light', label: props.lightLabel, icon: Sun },
  { value: 'dark', label: props.darkLabel, icon: Moon },
  { value: 'system', label: props.systemLabel, icon: Monitor },
])
</script>

<template>
  <CustomMark v-if="inAccount" color-key="appearance" tone="amber" soft class="size-9!"
    ><Moon class="size-4.5"
  /></CustomMark>
  <UiToggleGroup
    v-if="inline || inAccount"
    v-bind="$attrs"
    type="single"
    class="rounded-lg border"
    :class="{ 'max-w-full flex-wrap': inAccount }"
    :aria-label="label"
    data-ui-account-part="appearance"
    :model-value="colorMode.preference"
    @update:model-value="
      (value) => {
        if (typeof value === 'string') colorMode.preference = value
      }
    "
  >
    <UiToggleGroupItem
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      class="px-3.5 font-normal data-[state=on]:font-semibold"
      :class="
        inAccount
          ? 'h-auto max-w-full py-3 wrap-anywhere whitespace-normal md:py-1.75'
          : 'h-11 md:h-8.5'
      "
    >
      {{ option.label }}
    </UiToggleGroupItem>
  </UiToggleGroup>
  <UiDropdownMenu v-else v-bind="$attrs">
    <UiDropdownMenuTrigger as-child>
      <UiButton
        data-ui-account-part="appearance"
        variant="ghost"
        :size="showName ? 'default' : 'icon'"
        :aria-label="showName ? undefined : label"
        :title="label"
      >
        <span v-if="showName" class="sr-only">{{ label }}</span>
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
      <CustomThemeOptions
        :light-label="lightLabel"
        :dark-label="darkLabel"
        :system-label="systemLabel"
      />
    </UiDropdownMenuContent>
  </UiDropdownMenu>
</template>
