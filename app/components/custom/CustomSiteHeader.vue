<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { BookOpenText } from '@lucide/vue'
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
    docsUrl?: string
    docsLabel?: string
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
  { docsUrl: '', docsLabel: '', links: () => [], containerClass: 'max-w-6xl' },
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
      class="site-row"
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
      <!-- Keep the fragment boundaries when static-server removes the link. -->
      <a
        v-for="url in docsUrl.trim() && docsLabel.trim() ? [docsUrl] : []"
        :key="url"
        :href="url"
        :aria-label="docsLabel"
        :title="docsLabel"
        class="docs inline-flex min-h-9 shrink-0 items-center justify-center gap-1 rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <BookOpenText aria-hidden="true" class="size-4" />
        <span>{{ docsLabel }}</span>
      </a>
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
      <div class="site-controls ml-auto flex items-center gap-1">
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

<style scoped>
/* An empty URL can disappear after prerendering. Only compact rows that still have Docs. */
header:has(> .site-row > .docs) {
  container-type: inline-size;
}

.site-row:has(> .docs) > .site-controls {
  flex-wrap: wrap;
  justify-content: flex-end;
}

@container (width < 40rem) {
  .site-row:has(> .docs) {
    column-gap: 0.5rem;
    padding-inline: 0.5rem;
  }

  .site-row:has(> .docs) > nav {
    order: 0;
    flex-basis: auto;
  }
}

.site-row:has(> .docs) > a:first-child {
  flex: 1 1 2rem;
  max-width: max-content;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

@container (width < 32rem) {
  .docs {
    width: 1.5rem;
  }

  .docs span {
    display: none;
  }
}

@container (width < 20rem) {
  .site-row:has(> .docs) {
    column-gap: 0.25rem;
  }
}
</style>
