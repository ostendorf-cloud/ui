<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountLabels } from '#ui/accounts'
import { storeLocale } from '#ui/locale'
defineProps<{
  email?: string
  labels: AccountLabels
  locale: string
  locales: { code: string; name: string }[]
  pending: boolean
}>()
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
        ><UiButton variant="outline" :disabled="pending">{{
          labels.profile
        }}</UiButton></UiDropdownMenuTrigger
      >
      <UiDropdownMenuContent align="start" class="max-w-64">
        <UiDropdownMenuLabel class="break-all">{{ email }}</UiDropdownMenuLabel>
        <UiDropdownMenuItem @select="emit('navigate')">{{ labels.account }}</UiDropdownMenuItem>
        <UiDropdownMenuItem @select="emit('logout')">{{ labels.logout }}</UiDropdownMenuItem>
      </UiDropdownMenuContent>
    </UiDropdownMenu>
    <CustomLanguageSwitch
      :model-value="locale"
      :locales="locales"
      :label="labels.language"
      @update:model-value="choose"
    />
  </div>
</template>
