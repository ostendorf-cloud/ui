<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
const route = useRoute()
const signIn = computed(() => ['/sign-in', '/sign-in-single'].includes(route.path))
const groups = [
  { to: '/actions', label: 'Actions' },
  { to: '/forms', label: 'Forms' },
  { to: '/overlays', label: 'Overlays' },
  { to: '/navigation', label: 'Navigation' },
  { to: '/data', label: 'Data display' },
  { to: '/charts', label: 'Charts' },
  { to: '/conversation', label: 'Conversation' },
  { to: '/custom', label: 'Custom' },
  { to: '/app-parts', label: 'App parts' },
  { to: '/settings', label: 'Settings' },
  { to: '/legal', label: 'Legal' },
  { to: '/csp', label: 'Content policy' },
]

const locale = ref('en-US')
const locales = [
  { code: 'en-US', name: 'English' },
  { code: 'de-DE', name: 'Deutsch' },
]
</script>

<template>
  <UiTooltipProvider>
    <NuxtPage v-if="$route.path === '/account'" />
    <UiSidebarProvider v-else-if="$route.path === '/settings' && $route.query.layout === 'review'">
      <UiSidebar collapsible="offcanvas" role="complementary" aria-label="Sidebar">
        <UiSidebarHeader class="px-4 py-3 font-semibold">UI library</UiSidebarHeader>
        <UiSidebarContent>
          <nav aria-label="Pages" class="grid gap-1 px-2">
            <UiButton v-for="group in groups" :key="group.to" variant="ghost" size="sm" as-child>
              <NuxtLink :to="group.to" class="justify-start">{{ group.label }}</NuxtLink>
            </UiButton>
          </nav>
        </UiSidebarContent>
      </UiSidebar>
      <UiSidebarInset class="min-w-0 px-4 py-4 md:px-8 md:py-8">
        <CustomSidebarTrigger
          class="mb-3 min-h-11 min-w-11 self-start md:hidden"
          label="Toggle navigation"
        />
        <NuxtPage />
      </UiSidebarInset>
    </UiSidebarProvider>
    <div v-else class="min-h-screen">
      <header
        v-if="!signIn"
        :class="{ 'lg:sticky': $route.path !== '/settings' }"
        class="top-0 z-40 border-b bg-background"
      >
        <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <NuxtLink to="/" class="text-sm font-semibold">UI library</NuxtLink>
          <nav
            aria-label="Groups"
            class="order-last flex basis-full flex-wrap items-center gap-1 lg:order-none lg:flex-1 lg:basis-auto"
          >
            <UiButton v-for="group in groups" :key="group.to" variant="ghost" size="sm" as-child>
              <NuxtLink :to="group.to">{{ group.label }}</NuxtLink>
            </UiButton>
          </nav>
          <CustomHeaderControls
            v-if="
              !['/csp', '/settings', '/legal', '/navigation', '/provider-return'].includes(
                $route.path,
              )
            "
            v-model="locale"
            :locales="locales"
            language-label="Language"
            theme-label="Theme"
            light-label="Light"
            dark-label="Dark"
            system-label="System"
          />
        </div>
      </header>
      <main
        :class="{
          'mx-auto px-4 py-10': !signIn,
          'max-w-6xl': !signIn && !['/settings', '/page-frames'].includes($route.path),
        }"
      >
        <NuxtPage />
      </main>
    </div>
  </UiTooltipProvider>
</template>
