<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// A switch for the language. The trigger can also show the language name beside the flag instead of
// a code. It reports the chosen code and does not navigate: the app owns the route and keeps the
// user on the same page. The component holds no text of its own. Each language is listed under its
// own name, which the caller passes in `locales`.
defineProps<{
  /** The accessible name and the title of the trigger, for example "Language: Deutsch". */
  label: string
  showName?: boolean
  /** The languages, each with its code and its own name, for example Deutsch. */
  locales: { code: string; name: string }[]
}>()

/** The code of the active language. */
const modelValue = defineModel<string>({ required: true })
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
        <CustomLocaleFlag :code="modelValue" />
        <span v-if="showName" :lang="modelValue">{{
          locales.find((item) => item.code === modelValue)?.name
        }}</span>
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
