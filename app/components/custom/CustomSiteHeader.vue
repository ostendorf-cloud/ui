<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { cn } from 'cn'
import { storeLocale } from '#ui/locale'
import { SlotContent } from '#ui/slot-content'

// The header of a site: the name or logo, own content, the pages of the site and the two switches. It
// stays at the top, and on a phone its parts wrap, so nothing scrolls sideways. It stores the language
// the visitor picks and reports the code. The site navigates. It holds no text.
// Render the slot functions directly. When a slot holds only an empty list, <slot /> skips the
// fragment comments that static-server leaves behind when it removes the last link.
// Pass the function as a prop. With <component :is>, a new function for a dynamic slot would
// remount its contents on a parent update and lose focus and input values.
withDefaults(
  defineProps<{
    /** The address of the start page. */
    homeTo: string
    /** The accessible name of the link to the start page, and its text without the logo slot. */
    homeLabel: string
    /** The accessible name of the navigation. */
    navLabel: string
    /** The pages of the site. Without one there is no navigation. */
    links?: { to: string; label: string }[]
    containerClass?: string
    locales: { code: string; name: string }[]
    languageLabel: string
    themeLabel: string
    lightLabel: string
    darkLabel: string
    systemLabel: string
  }>(),
  { links: () => [], containerClass: 'max-w-6xl' },
)

/** The code of the active language. */
const modelValue = defineModel<string>({ required: true })

function choose(code: string) {
  storeLocale(code)
  modelValue.value = code
}
</script>

<template>
  <header class="sticky top-0 z-40 border-b bg-background">
    <div
      :class="
        cn(
          'mx-auto flex w-full flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2 sm:px-6',
          containerClass,
        )
      "
    >
      <NuxtLink
        :to="homeTo"
        :aria-label="homeLabel"
        class="rounded-md font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <slot name="logo">{{ homeLabel }}</slot>
      </NuxtLink>
      <div class="contents"><SlotContent :content="$slots.default" /></div>
      <nav
        v-if="links.length > 0"
        :aria-label="navLabel"
        class="order-last flex basis-full flex-wrap gap-x-4 gap-y-1 text-sm sm:order-none sm:basis-auto"
      >
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="rounded-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>
      <div class="ml-auto flex items-center gap-1">
        <CustomHeaderControls
          :model-value="modelValue"
          :locales="locales"
          :language-label="languageLabel"
          :theme-label="themeLabel"
          :light-label="lightLabel"
          :dark-label="darkLabel"
          :system-label="systemLabel"
          @update:model-value="choose"
        />
        <div class="contents"><SlotContent :content="$slots.controls" /></div>
      </div>
    </div>
  </header>
</template>
