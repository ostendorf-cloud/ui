<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountLabels } from '#ui/accounts'
import { profileName } from '#ui/accounts/actions'
import { storeLocale } from '#ui/locale'
const props = defineProps<{
  email?: string
  accountId?: string
  displayName?: string
  firstName?: string | null
  lastName?: string | null
  pictureUrl?: string
  labels: AccountLabels
  locale: string
  locales: { code: string; name: string }[]
  pending: boolean
}>()
const identity = computed(() => profileName(props))
const emit = defineEmits<{ navigate: []; logout: []; locale: [value: string] }>()
function choose(code: string) {
  storeLocale(code)
  emit('locale', code)
}
</script>
<template>
  <div class="flex flex-wrap items-center gap-2">
    <UiDropdownMenu v-if="email">
      <UiDropdownMenuTrigger as-child
        ><UiButton data-layout-control="user-menu sign-out" variant="outline" :disabled="pending"
          ><CustomAvatar
            v-if="accountId"
            :account-id="accountId"
            :identity="identity || email"
            :picture-url="pictureUrl"
            decorative
          />{{ labels.profile }}</UiButton
        ></UiDropdownMenuTrigger
      >
      <UiDropdownMenuContent align="start" class="max-w-64">
        <UiDropdownMenuLabel class="break-all whitespace-normal"
          ><span v-if="identity && identity !== email" class="block">{{ identity }}</span
          >{{ email }}</UiDropdownMenuLabel
        >
        <UiDropdownMenuItem @select="emit('navigate')">{{ labels.account }}</UiDropdownMenuItem>
        <UiDropdownMenuItem @select="emit('logout')">{{ labels.logout }}</UiDropdownMenuItem>
      </UiDropdownMenuContent>
    </UiDropdownMenu>
    <CustomLanguageSwitch
      v-if="locales.length > 1"
      :model-value="locale"
      :locales="locales"
      :label="labels.language"
      @update:model-value="choose"
    />
  </div>
</template>
