<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ChevronsUpDown, Monitor, Moon, Sun, Settings, LogOut } from '@lucide/vue'
import type { RouteLocationRaw } from 'vue-router'
import type { UserMenuLabels } from '#ui/user-menu'
const props = defineProps<{
  variant?: 'sidebar' | 'button'
  accountId: string
  name: string
  pictureUrl?: string
  locales: { code: string; name: string }[]
  settingsTo?: RouteLocationRaw
  labels: UserMenuLabels
}>()
defineEmits<{ signOut: [] }>()
const locale = defineModel<string>({ required: true })
const button = computed(() => props.variant === 'button')
const avatar = computed(() => ({
  identity: props.name,
  accountId: props.accountId,
  pictureUrl: props.pictureUrl,
  decorative: true,
}))
</script>
<template>
  <UiDropdownMenu>
    <UiDropdownMenuTrigger v-if="button" as-child
      ><UiButton
        variant="ghost"
        size="icon"
        :data-layout-control="
          locales.length > 1 ? 'user-menu sign-out language' : 'user-menu sign-out'
        "
        :aria-label="labels.menu + ' ' + name"
        ><CustomAvatar v-bind="avatar" /></UiButton
    ></UiDropdownMenuTrigger>
    <UiSidebarMenu v-else
      ><UiSidebarMenuItem
        ><UiDropdownMenuTrigger as-child
          ><UiSidebarMenuButton
            size="lg"
            :data-layout-control="
              locales.length > 1 ? 'user-menu sign-out language' : 'user-menu sign-out'
            "
            :aria-label="labels.menu + ' ' + name"
            ><CustomAvatar v-bind="avatar" /><span class="truncate">{{ name }}</span
            ><ChevronsUpDown
              class="ml-auto" /></UiSidebarMenuButton></UiDropdownMenuTrigger></UiSidebarMenuItem
    ></UiSidebarMenu>
    <UiDropdownMenuContent
      :side="button ? 'bottom' : 'top'"
      :align="button ? 'end' : 'start'"
      class="min-w-48 max-w-72"
    >
      <UiDropdownMenuLabel v-if="button" class="break-words">{{ name }}</UiDropdownMenuLabel>
      <UiDropdownMenuSub v-if="locales.length > 1"
        ><UiDropdownMenuSubTrigger
          ><CustomLocaleFlag :code="locale" />{{ labels.language }}</UiDropdownMenuSubTrigger
        ><UiDropdownMenuSubContent
          ><CustomLanguageOptions v-model="locale" :locales="locales" /></UiDropdownMenuSubContent
      ></UiDropdownMenuSub>
      <UiDropdownMenuSub
        ><UiDropdownMenuSubTrigger
          ><Sun class="theme-icon theme-icon-light" /><Moon
            class="theme-icon theme-icon-dark"
          /><Monitor class="theme-icon theme-icon-system" />{{
            labels.theme
          }}</UiDropdownMenuSubTrigger
        ><UiDropdownMenuSubContent
          ><CustomThemeOptions
            :light-label="labels.light"
            :dark-label="labels.dark"
            :system-label="labels.system" /></UiDropdownMenuSubContent
      ></UiDropdownMenuSub>
      <template v-if="$slots.default"><UiDropdownMenuSeparator /><slot /></template>
      <UiDropdownMenuSeparator />
      <UiDropdownMenuItem v-if="settingsTo" as-child
        ><NuxtLink :to="settingsTo"><Settings />{{ labels.settings }}</NuxtLink></UiDropdownMenuItem
      >
      <UiDropdownMenuItem @select="$emit('signOut')"
        ><LogOut />{{ labels.signOut }}</UiDropdownMenuItem
      >
    </UiDropdownMenuContent>
  </UiDropdownMenu>
</template>
