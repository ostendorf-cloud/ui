<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// A switch for the language, built as a dropdown menu and not as a select: the select writes a style
// element at run time, which a strict CSP forbids. It reports the chosen code and does not navigate: the
// app owns the route and keeps the user on the same page. The component holds no text of its own. Each
// language is listed under its own name, which the caller passes in `locales`.
defineProps<{
  /** The accessible name and the title of the trigger, for example "Language: Deutsch". */
  label: string
  /** The languages, each with its code and its own name, for example Deutsch. */
  locales: { code: string; name: string }[]
  /** Show the name of the active language next to its flag. */
  showName?: boolean
}>()

/** The code of the active language. */
const modelValue = defineModel<string>({ required: true })
</script>

<template>
  <UiDropdownMenu>
    <UiDropdownMenuTrigger as-child>
      <UiButton
        v-if="showName"
        variant="ghost"
        size="sm"
        class="h-9 gap-1.5 px-2.5"
        :aria-label="label"
        :title="label"
      >
        <CustomLocaleFlag :code="modelValue" />
        <span class="text-sm font-medium">{{
          locales.find((locale) => locale.code === modelValue)?.name
        }}</span>
      </UiButton>
      <UiButton v-else variant="ghost" size="icon" :aria-label="label" :title="label">
        <CustomLocaleFlag :code="modelValue" />
      </UiButton>
    </UiDropdownMenuTrigger>
    <UiDropdownMenuContent align="end" class="min-w-40">
      <UiDropdownMenuRadioGroup v-model="modelValue">
        <UiDropdownMenuRadioItem v-for="locale in locales" :key="locale.code" :value="locale.code">
          <CustomLocaleFlag :code="locale.code" />
          <span :lang="locale.code">{{ locale.name }}</span>
        </UiDropdownMenuRadioItem>
      </UiDropdownMenuRadioGroup>
    </UiDropdownMenuContent>
  </UiDropdownMenu>
</template>
