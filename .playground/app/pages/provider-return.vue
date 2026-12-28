<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import DemoAccounts from '../accounts/DemoAccounts.vue'
import { takeProviderReturn, type ProviderReturn } from '#ui/accounts'
import DirectReturn from '../accounts/DirectReturn.vue'
import { fixture } from '../accounts/fixture'

const scenario = sessionStorage.getItem('demo-flow')
const direct = scenario === 'direct' || scenario === 'blocked'
const config = fixture('redirect', [])
const result = shallowRef<ProviderReturn>()
const duplicate = ref(false)
const router = useRouter()
onMounted(async () => {
  if (!direct) return
  const remove = scenario === 'blocked' ? router.beforeEach(() => false) : undefined
  try {
    const first = await takeProviderReturn(router, config)
    if (!remove) duplicate.value = !!(await takeProviderReturn(router, config))
    result.value = first
  } finally {
    remove?.()
  }
})
</script>
<template>
  <div>
    <h1>Provider return</h1>
    <DemoAccounts v-if="!direct" />
    <template v-else-if="result">
      <output>{{ duplicate }}</output>
      <DirectReturn :config="config" :result="result" />
      <DirectReturn :config="config" :result="result" />
    </template>
  </div>
</template>
