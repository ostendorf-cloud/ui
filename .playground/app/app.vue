<script setup lang="ts">
import { Moon, Monitor, Sun } from '@lucide/vue'

const colorMode = useColorMode()

const groups = [
  { to: '/actions', label: 'Actions' },
  { to: '/forms', label: 'Forms' },
  { to: '/overlays', label: 'Overlays' },
  { to: '/navigation', label: 'Navigation' },
  { to: '/data', label: 'Data display' },
  { to: '/conversation', label: 'Conversation' },
]

const themes = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
]
</script>

<template>
  <div class="min-h-screen">
    <header class="sticky top-0 z-40 border-b bg-background">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <NuxtLink to="/" class="text-sm font-semibold">UI library</NuxtLink>
        <nav aria-label="Groups" class="flex flex-1 flex-wrap items-center gap-1">
          <UiButton v-for="group in groups" :key="group.to" variant="ghost" size="sm" as-child>
            <NuxtLink :to="group.to">{{ group.label }}</NuxtLink>
          </UiButton>
        </nav>
        <div role="group" aria-label="Theme" class="flex items-center gap-1">
          <UiButton
            v-for="theme in themes"
            :key="theme.value"
            :variant="colorMode.preference === theme.value ? 'secondary' : 'ghost'"
            size="icon-sm"
            :aria-label="theme.label"
            :aria-pressed="colorMode.preference === theme.value"
            @click="colorMode.preference = theme.value"
          >
            <component :is="theme.icon" />
          </UiButton>
        </div>
      </div>
    </header>
    <main class="mx-auto max-w-6xl px-4 py-10">
      <NuxtPage />
    </main>
  </div>
</template>
