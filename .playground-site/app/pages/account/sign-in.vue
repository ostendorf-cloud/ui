<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { fixture } from '../../../../.playground/app/accounts/fixture'
import { english } from '../../../../.playground/app/accounts/labels'
import type { AccountConfig } from '#ui/accounts'
const config = shallowRef<AccountConfig>()
onMounted(() => {
  config.value = {
    ...fixture('redirect', []),
    providerReturnPath: '/account/return',
    returnTo: '/account/destination/',
  }
})
</script>
<template>
  <CustomAccounts
    v-if="config"
    :config="config"
    :labels="english"
    locale="en-US"
    :locales="[]"
    :sign-in="{ divider: 'or' }"
  />
</template>
