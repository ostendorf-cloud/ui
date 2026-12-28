<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { SettingsLabels } from '#ui/settings'
defineProps<{
  labels: SettingsLabels
  consequences: string
  pending?: boolean
  error?: string
  success?: string
}>()
defineEmits<{ review: [] }>()
</script>
<template>
  <CustomSettingsCard :title="labels.delete">
    <p>{{ consequences }}</p>
    <slot
      ><UiButton
        type="button"
        variant="destructive"
        class="h-auto min-h-11 max-w-full whitespace-normal"
        :disabled="pending"
        @click="$emit('review')"
        >{{ labels.review }}</UiButton
      ></slot
    >
    <p v-if="pending" role="status">{{ labels.pending }}</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <p v-else-if="success" role="status">{{ success }}</p>
  </CustomSettingsCard>
</template>
