<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import DemoAccounts from '../accounts/DemoAccounts.vue'
import IdentityConfirmationExamples from '../accounts/IdentityConfirmationExamples.vue'
import { takeProviderReturn, type ProviderResume, type ProviderReturn } from '#ui/accounts'
import DirectReturn from '../accounts/DirectReturn.vue'
import { fixture } from '../accounts/fixture'

const scenario = sessionStorage.getItem('demo-flow')
const resume = shallowRef<ProviderResume>()
const appAction = scenario === 'create_api_key' && !document.cookie.includes('demo-server=yes')
const direct = scenario === 'direct' || scenario === 'blocked'
const config = fixture('redirect', [])
const result = shallowRef<ProviderReturn>()
const duplicate = ref(false)
const router = useRouter()
onMounted(async () => {
  if (appAction) {
    const returned = await takeProviderReturn(router, config)
    resume.value = returned?.resume
    result.value = returned
    return
  }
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
    <IdentityConfirmationExamples v-if="resume" :resume="resume" />
    <DemoAccounts v-else-if="!direct && !appAction" />
    <template v-else-if="result">
      <output>{{ duplicate }}</output>
      <DirectReturn :config="config" :result="result" />
      <DirectReturn :config="config" :result="result" />
    </template>
  </div>
</template>
