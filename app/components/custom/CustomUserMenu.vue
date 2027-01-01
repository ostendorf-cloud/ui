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
  accountNavigation?: {
    accountTo: RouteLocationRaw
    settingsTo: RouteLocationRaw
    label: string
    accountDescription?: string
    settingsDescription?: string
  }
  labels: UserMenuLabels
}>()
defineEmits<{ signOut: [] }>()
const locale = defineModel<string>()
const button = computed(() => props.variant === 'button')
const descriptionId = useId()
const hasDescriptions = computed(
  () =>
    !!(props.accountNavigation?.accountDescription || props.accountNavigation?.settingsDescription),
)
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
      :class="
        hasDescriptions
          ? 'w-72 max-w-(--reka-dropdown-menu-content-available-width) rounded-xl p-1.5'
          : 'min-w-48 max-w-72'
      "
    >
      <UiDropdownMenuLabel v-if="button" class="break-words">{{ name }}</UiDropdownMenuLabel>
      <UiDropdownMenuItem
        v-if="accountNavigation"
        as-child
        :text-value="accountNavigation.label"
        :class="accountNavigation.accountDescription && 'gap-2.5 rounded-md p-2.5'"
      >
        <NuxtLink
          :to="accountNavigation.accountTo"
          :aria-label="accountNavigation.accountDescription ? accountNavigation.label : undefined"
          :aria-describedby="
            accountNavigation.accountDescription ? descriptionId + '-account' : undefined
          "
        >
          <UserRound />
          <span v-if="accountNavigation.accountDescription" class="min-w-0 wrap-anywhere">
            <span class="block font-semibold">{{ accountNavigation.label }}</span>
            <span :id="descriptionId + '-account'" class="block text-muted-foreground">{{
              accountNavigation.accountDescription
            }}</span>
          </span>
          <template v-else>{{ accountNavigation.label }}</template>
        </NuxtLink>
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
      <UiDropdownMenuItem
        v-if="accountNavigation || settingsTo"
        as-child
        :text-value="labels.settings"
        :class="accountNavigation?.settingsDescription && 'gap-2.5 rounded-md p-2.5'"
      >
        <NuxtLink
          :to="accountNavigation?.settingsTo ?? settingsTo!"
          :aria-label="accountNavigation?.settingsDescription ? labels.settings : undefined"
          :aria-describedby="
            accountNavigation?.settingsDescription ? descriptionId + '-settings' : undefined
          "
        >
          <Settings />
          <span v-if="accountNavigation?.settingsDescription" class="min-w-0 wrap-anywhere">
            <span class="block font-semibold">{{ labels.settings }}</span>
            <span :id="descriptionId + '-settings'" class="block text-muted-foreground">{{
              accountNavigation.settingsDescription
            }}</span>
          </span>
          <template v-else>{{ labels.settings }}</template>
        </NuxtLink>
      </UiDropdownMenuItem>
      <UiDropdownMenuSeparator v-if="accountNavigation" />
      <UiDropdownMenuItem @select="$emit('signOut')"
        ><LogOut />{{ labels.signOut }}</UiDropdownMenuItem
      >
    </UiDropdownMenuContent>
  </UiDropdownMenu>
</template>
