<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { preferredLocale } from '#ui/locale'
import { takeMailLink, type MailLink } from '#ui/accounts'
import { fixture } from './fixture'
import { english, german } from './labels'
const locale = ref<string>(preferredLocale(['en-US', 'de-DE'], 'en-US'))
const locales = [
  { code: 'en-US', name: 'English' },
  { code: 'de-DE', name: 'Deutsch' },
]
const mode = ref('full')
const requests = ref<string[]>([])
const config = computed(() => fixture(mode.value, requests.value))
const disabled = { apiKeys: false, deletion: false, confirmationMail: false, totpSetup: false }
const router = useRouter()
const mail = shallowRef<MailLink>()
onMounted(async () => {
  if (location.search === '?mail=reset' && location.hash) {
    const link = await takeMailLink(router, 'reset')
    if (link) {
      mode.value = 'reset'
      mail.value = link
    }
  }
})
watch(
  mode,
  (value) => {
    const action = value === 'resetOther' ? 'reset' : value
    mail.value =
      action === 'confirmEmail' || action === 'reset'
        ? { action, token: 'm'.repeat(43) }
        : undefined
  },
  { flush: 'sync' },
)
const panel = ref<HTMLElement>()
</script>
<template>
  <div ref="panel" class="grid gap-3">
    <UiLabel for="account-demo">Account demo</UiLabel>
    <UiNativeSelect id="account-demo" v-model="mode">
      <option
        v-for="option in [
          'full',
          'restricted',
          'mixed',
          'slow',
          'fail',
          'expired',
          'missing',
          'fresh',
          'refreshFailure',
          'sessionLoss',
          'cancel',
          'unsupported',
          'reset',
          'resetOther',
          'confirmEmail',
        ]"
        :key="option"
        :value="option"
      >
        {{ option }}
      </option>
    </UiNativeSelect>
    <p>Use demo-password for deletion, 123456 for the authenticator or abcde-23456 for recovery.</p>
    <CustomAccounts
      :key="mode"
      :config="config"
      :labels="locale === 'de-DE' ? german : english"
      :actions="mode === 'restricted' ? disabled : undefined"
      :mail="mail"
      :locale="locale"
      :locales="locales"
      @locale="locale = $event"
      @navigate="panel?.scrollIntoView()"
    />
    <details>
      <summary>Demo requests</summary>
      <ol>
        <li v-for="(request, i) in requests" :key="i">{{ request }}</li>
      </ol>
    </details>
  </div>
</template>
