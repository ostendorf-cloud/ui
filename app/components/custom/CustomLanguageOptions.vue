<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{
  /** The languages, each with its code and its own name, for example Deutsch. */
  locales: { code: string; name: string }[]
}>()

/** The code of the active language. */
const modelValue = defineModel<string>({ required: true })
</script>
<template>
  <UiDropdownMenuRadioGroup v-model="modelValue">
    <UiDropdownMenuRadioItem v-for="locale in locales" :key="locale.code" :value="locale.code">
      <CustomLocaleFlag :code="locale.code" />
      <span :lang="locale.code">{{ locale.name }}</span>
    </UiDropdownMenuRadioItem>
  </UiDropdownMenuRadioGroup>
</template>
