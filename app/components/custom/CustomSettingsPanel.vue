<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { settingsActive } from '#ui/settings/panel'
const props = defineProps<{ active: boolean }>()
provide(
  settingsActive,
  computed(() => props.active),
)
</script>
<template>
  <div v-show="active" :inert="!active" class="space-y-6"><slot /></div>
</template>
