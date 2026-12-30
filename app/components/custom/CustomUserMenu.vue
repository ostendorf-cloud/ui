<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ChevronsUpDown, Monitor, Moon, Sun, Settings, LogOut, UserRound } from '@lucide/vue'
import type { RouteLocationRaw } from 'vue-router'
import type { UserMenuLabels } from '#ui/user-menu'
const props = defineProps<{
  variant?: 'sidebar' | 'button'
  accountId: string
  name: string
  pictureUrl?: string
  locales?: { code: string; name: string }[]
  settingsTo?: RouteLocationRaw
  accountNavigation?: { accountTo: RouteLocationRaw; settingsTo: RouteLocationRaw; label: string }
  labels: UserMenuLabels
}>()
defineEmits<{ signOut: [] }>()
const locale = defineModel<string>()
const button = computed(() => props.variant === 'button')
const controls = computed(() =>
  !props.accountNavigation && (props.locales?.length ?? 0) > 1
    ? 'user-menu sign-out language'
    : 'user-menu sign-out',
)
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
        :data-layout-control="controls"
        :aria-label="labels.menu + ' ' + name"
        ><CustomAvatar v-bind="avatar" /></UiButton
    ></UiDropdownMenuTrigger>
    <UiSidebarMenu v-else
      ><UiSidebarMenuItem
        ><UiDropdownMenuTrigger as-child
          ><UiSidebarMenuButton
            size="lg"
            :data-layout-control="controls"
            :aria-label="accountNavigation ? undefined : labels.menu + ' ' + name"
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
      <UiDropdownMenuItem v-if="accountNavigation" as-child>
        <NuxtLink :to="accountNavigation.accountTo"
          ><UserRound />{{ accountNavigation.label }}</NuxtLink
        >
      </UiDropdownMenuItem>
      <template v-else>
        <UiDropdownMenuSub v-if="locales && locales.length > 1 && locale !== undefined"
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
      </template>
      <UiDropdownMenuItem v-if="accountNavigation || settingsTo" as-child
        ><NuxtLink :to="accountNavigation?.settingsTo ?? settingsTo!"
          ><Settings />{{ labels.settings }}</NuxtLink
        ></UiDropdownMenuItem
      >
      <UiDropdownMenuSeparator v-if="accountNavigation" />
      <UiDropdownMenuItem @select="$emit('signOut')"
        ><LogOut />{{ labels.signOut }}</UiDropdownMenuItem
      >
    </UiDropdownMenuContent>
  </UiDropdownMenu>
</template>
