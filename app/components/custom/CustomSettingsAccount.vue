<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { SettingsLabels } from '#ui/settings'
defineProps<{ labels: SettingsLabels; displayName: string; email?: string }>()
</script>
<template>
  <CustomSettingsCard :title="labels.account">
    <div v-if="displayName || email">
      <p v-if="displayName" class="font-medium">{{ displayName }}</p>
      <p v-if="email" class="text-sm text-muted-foreground">{{ email }}</p>
    </div>
    <slot />
  </CustomSettingsCard>
</template>
