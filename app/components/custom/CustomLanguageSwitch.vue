<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Languages } from '@lucide/vue'

// A switch for the language. It reports the chosen code and does not navigate: the app owns the
// route and keeps the user on the same page. The component holds no text of its own. Each language
// is listed under its own name, which the caller passes in `locales`.
defineProps<{
  /** The accessible name of the switch, for example "Language". */
  label: string
  /** The languages, each with its code and its own name, for example Deutsch. */
  locales: { code: string; name: string }[]
}>()

/** The code of the active language. */
const modelValue = defineModel<string>({ required: true })
</script>

<template>
  <UiSelect v-model="modelValue">
    <UiSelectTrigger :aria-label="label" size="sm" class="min-w-36">
      <Languages />
      <UiSelectValue />
    </UiSelectTrigger>
    <UiSelectContent>
      <UiSelectItem v-for="locale in locales" :key="locale.code" :value="locale.code">
        {{ locale.name }}
      </UiSelectItem>
    </UiSelectContent>
  </UiSelect>
</template>
