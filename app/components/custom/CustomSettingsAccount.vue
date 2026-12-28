<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { SettingsLabels } from '#ui/settings'
defineProps<{ labels: SettingsLabels; displayName: string; email: string }>()
</script>
<template>
  <CustomSettingsCard :title="labels.account">
    <div>
      <p class="font-medium">{{ displayName }}</p>
      <p class="text-sm text-muted-foreground">{{ email }}</p>
    </div>
    <slot />
  </CustomSettingsCard>
</template>
