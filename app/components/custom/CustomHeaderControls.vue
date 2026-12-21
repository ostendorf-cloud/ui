<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// The language switch and the theme switch of a header as one group. The gap is fixed here, so a site
// cannot place the controls wrong. A site with one language passes fewer than two locales and gets only
// the theme switch. The component holds no text: every label comes from the caller.
defineProps<{
  /** The languages, each with its code and its own name, for example Deutsch. */
  locales: { code: string; name: string }[]
  /** The accessible name of the language switch, for example "Language: Deutsch". */
  languageLabel: string
  /** The accessible name of the theme switch, for example "Theme". */
  themeLabel: string
  /** The name of the light choice. */
  lightLabel: string
  /** The name of the dark choice. */
  darkLabel: string
  /** The name of the choice that follows the system. */
  systemLabel: string
}>()

/** The code of the active language. */
const modelValue = defineModel<string>({ required: true })
</script>

<template>
  <div class="flex items-center gap-1">
    <CustomLanguageSwitch
      v-if="locales.length > 1"
      v-model="modelValue"
      :label="languageLabel"
      :locales="locales"
    />
    <CustomThemeSwitch
      :label="themeLabel"
      :light-label="lightLabel"
      :dark-label="darkLabel"
      :system-label="systemLabel"
    />
  </div>
</template>
