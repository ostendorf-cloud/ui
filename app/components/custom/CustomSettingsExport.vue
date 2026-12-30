<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { SettingsLabels } from '#ui/settings'
defineProps<{
  labels: SettingsLabels
  actions: readonly {
    id: string
    label: string
    description: string
    pending?: boolean
    success?: string
    error?: string
  }[]
}>()
defineEmits<{ export: [id: string] }>()
</script>
<template>
  <CustomSettingsCard data-ui-account-part="export" :title="labels.export">
    <div v-for="action in actions" :key="action.id" class="space-y-2">
      <p>{{ action.description }}</p>
      <UiButton
        type="button"
        class="h-auto min-h-11 max-w-full whitespace-normal"
        :disabled="action.pending"
        @click="$emit('export', action.id)"
        >{{ action.label }}</UiButton
      >
      <p v-if="action.pending" role="status">{{ labels.pending }}</p>
      <p v-else-if="action.error" role="alert">{{ action.error }}</p>
      <p v-else-if="action.success" role="status">{{ action.success }}</p>
    </div>
  </CustomSettingsCard>
</template>
