<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { fixture } from '../../../../.playground/app/accounts/fixture'
import { english } from '../../../../.playground/app/accounts/labels'
import { takeProviderReturn, type AccountConfig, type ProviderReturn } from '#ui/accounts'
const router = useRouter()
const config = shallowRef<AccountConfig>()
const result = shallowRef<ProviderReturn>()
const ready = ref(false)
onMounted(async () => {
  config.value = { ...fixture('redirect', []), providerReturnPath: '/account/return' }
  if (sessionStorage.getItem('reject-navigation')) {
    const remove = router.beforeEach(async (to) => {
      if (to.path !== '/account/destination/') return
      remove()
      await new Promise<void>((resolve) =>
        window.addEventListener('continue-navigation', () => resolve(), { once: true }),
      )
      return false
    })
  }
  result.value = await takeProviderReturn(router, config.value)
  ready.value = true
})
</script>
<template>
  <p v-if="!ready" role="status">{{ english.pending }}</p>
  <CustomAccounts
    v-else-if="config && result"
    :config="config"
    :provider-return="result"
    :labels="english"
    locale="en-US"
    :locales="[]"
  />
  <NuxtLink v-else to="/account/sign-in/">{{ english.retry }}</NuxtLink>
</template>
