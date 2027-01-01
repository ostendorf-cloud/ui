<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ChevronDown, Globe } from '@lucide/vue'
import { Primitive } from 'reka-ui'
import { accountAppearance } from '#ui/settings/panel'

// A switch for the language. The trigger can also show the language name beside the flag instead of
// a code. It reports the chosen code and does not navigate: the app owns the route and keeps the
// user on the same page. The component holds no text of its own. Each language is listed under its
// own name, which the caller passes in `locales`. In the appearance card of the account page it adds
// the tile of its row and looks like a select.
defineOptions({ inheritAttrs: false })
defineProps<{
  /** The accessible name and the title of the trigger, for example "Language: Deutsch". */
  label: string
  showName?: boolean
  /** The languages, each with its code and its own name, for example Deutsch. */
  locales: { code: string; name: string }[]
}>()

/** The code of the active language. */
const modelValue = defineModel<string>({ required: true })
const inAccount = inject(accountAppearance, false)
</script>

<template>
  <Primitive :as-child="!inAccount" :data-account-language="inAccount ? '' : undefined">
    <CustomMark v-if="inAccount" color-key="language" tone="amber" soft class="size-9!"
      ><Globe class="size-4.5"
    /></CustomMark>
    <UiDropdownMenu v-bind="$attrs">
      <UiDropdownMenuTrigger as-child>
        <UiButton
          data-ui-account-part="language"
          data-layout-control="language"
          :variant="inAccount ? 'outline' : 'ghost'"
          :class="{ 'h-11 bg-transparent px-3! md:h-9 dark:bg-transparent': inAccount }"
          :size="showName ? 'default' : 'icon'"
          :aria-label="showName ? undefined : label"
          :title="label"
        >
          <span v-if="showName" class="sr-only">{{ label }}</span>
          <CustomLocaleFlag v-if="!inAccount || !showName" :code="modelValue" />
          <span v-if="showName" :lang="modelValue">{{
            locales.find((item) => item.code === modelValue)?.name
          }}</span>
          <ChevronDown v-if="inAccount" aria-hidden="true" />
        </UiButton>
      </UiDropdownMenuTrigger>
      <UiDropdownMenuContent align="end" class="min-w-40">
        <CustomLanguageOptions v-model="modelValue" :locales="locales" />
      </UiDropdownMenuContent>
    </UiDropdownMenu>
  </Primitive>
</template>
