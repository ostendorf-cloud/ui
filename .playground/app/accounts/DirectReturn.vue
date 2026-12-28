<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { useAccounts, type AccountConfig, type ProviderReturn } from '#ui/accounts'
import { english } from './labels'

const props = defineProps<{ config: AccountConfig; result: ProviderReturn }>()
const state = useAccounts(props.config, () => english, undefined, undefined, props.result)
</script>
<template>
  <output>{{ state.message }}</output>
</template>
