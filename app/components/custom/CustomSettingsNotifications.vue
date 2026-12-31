<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { SettingsLabels } from '#ui/settings'
defineProps<{
  labels: SettingsLabels
  modelValue: boolean
  available: boolean
  permission: NotificationPermission
  pending?: boolean
  success?: string
  error?: string
}>()
defineEmits<{ 'update:modelValue': [value: boolean] }>()
const id = useId()
</script>
<template>
  <CustomSettingsCard :title="labels.notifications">
    <CustomSettingsRow>
      <label :for="id" class="text-sm font-medium">{{ labels.browser }}</label>
      <template #control>
        <UiSwitch
          :id="id"
          :model-value="modelValue"
          :disabled="!available || permission === 'denied' || pending"
          @update:model-value="$emit('update:modelValue', $event)"
        />
      </template>
    </CustomSettingsRow>
    <p v-if="!available" role="status">{{ labels.unsupported }}</p>
    <p v-else-if="permission === 'denied'" role="status">{{ labels.denied }}</p>
    <p v-else-if="pending" role="status">{{ labels.pending }}</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <p v-else-if="success" role="status">{{ success }}</p>
    <slot />
  </CustomSettingsCard>
</template>
