<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { useSidebar } from '#ui/components/ui/sidebar'

interface Entry {
  id: string
  to: RouteLocationRaw
  label: string
  icon: Component
  active?: boolean
}

defineProps<{
  label: string
  groups: readonly { id: string; label?: string; entries: readonly Entry[] }[]
}>()
const route = useRoute()
const { setOpenMobile } = useSidebar()
watch(
  () => route.path,
  () => setOpenMobile(false),
)
</script>

<template>
  <nav :aria-label="label">
    <template v-for="group in groups" :key="group.id">
      <UiSidebarGroup
        v-if="group.entries.length"
        :aria-label="group.label"
        :role="group.label ? 'group' : undefined"
      >
        <UiSidebarGroupLabel v-if="group.label">{{ group.label }}</UiSidebarGroupLabel>
        <UiSidebarGroupContent>
          <UiSidebarMenu>
            <UiSidebarMenuItem v-for="entry in group.entries" :key="entry.id">
              <NuxtLink v-slot="{ href, navigate, isExactActive }" :to="entry.to" custom>
                <UiSidebarMenuButton
                  as-child
                  :is-active="entry.active ?? isExactActive"
                  class="h-9 max-md:h-11"
                >
                  <a
                    :href="href ?? undefined"
                    :aria-current="(entry.active ?? isExactActive) ? 'page' : undefined"
                    @click="navigate"
                  >
                    <component :is="entry.icon" aria-hidden="true" />
                    <span>{{ entry.label }}</span>
                    <slot name="trailing" :entry="entry" />
                  </a>
                </UiSidebarMenuButton>
              </NuxtLink>
            </UiSidebarMenuItem>
          </UiSidebarMenu>
        </UiSidebarGroupContent>
      </UiSidebarGroup>
    </template>
  </nav>
</template>
