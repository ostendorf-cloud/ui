<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { settingsActive } from '#ui/settings/panel'
import type { SettingsLabels } from '#ui/settings'
defineProps<{ labels: SettingsLabels; locales: { code: string; name: string }[]; locale: string }>()
defineEmits<{ 'update:locale': [code: string] }>()
const active = inject(
  settingsActive,
  computed(() => true),
)
</script>
<template>
  <CustomSettingsCard data-ui-account-part="language and appearance" :title="labels.appearance">
    <div v-if="active" class="divide-y [&_button]:min-h-11">
      <div class="flex flex-wrap items-center justify-between gap-2">
        {{ labels.language }}
        <CustomLanguageSwitch
          show-name
          :model-value="locale"
          :locales="locales"
          :label="labels.language"
          @update:model-value="$emit('update:locale', $event)"
        />
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        {{ labels.theme }}
        <CustomThemeSwitch
          show-name
          :label="labels.theme"
          :light-label="labels.light"
          :dark-label="labels.dark"
          :system-label="labels.system"
        />
      </div>
    </div>
  </CustomSettingsCard>
</template>
