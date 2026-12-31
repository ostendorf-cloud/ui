<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Inbox } from '@lucide/vue'
import { useAccounts } from '#ui/accounts'
import { fixture } from '../accounts/fixture'
import { english, german } from '../accounts/labels'
const route = useRoute()
const locale = ref(route.query.locale === 'de-DE' ? 'de-DE' : 'en-US')
const de = computed(() => locale.value === 'de-DE')
const labels = computed(() => (de.value ? german : english))
const state = useAccounts(
  fixture(
    route.query.signed ? 'deleteFactor' : route.query.only ? 'providerOnly' : 'signInDraft',
    [],
  ),
  () => labels.value,
)
</script>
<template>
  <div class="mx-auto grid min-h-dvh max-w-[1280px] items-center px-5 py-16">
    <div class="justify-self-end">
      <UiNativeSelect v-model="locale" data-layout-control="language" :aria-label="labels.language"
        ><option value="de-DE">Deutsch</option>
        <option value="en-US">English</option></UiNativeSelect
      >
    </div>
    <h1 v-if="state.snapshot?.account">{{ labels.profile }}</h1>
    <CustomSignIn
      primary
      :state="state"
      :labels="labels"
      :heading="de ? 'Bei Beispiel anmelden' : 'Sign in to Example'"
      :divider="de ? 'oder' : 'or'"
      :legal="[
        { href: '/legal', label: de ? 'Datenschutz' : 'Privacy' },
        { href: '/legal#terms', label: de ? 'Bedingungen' : 'Terms' },
      ]"
    >
      <template #logo><Inbox class="size-10" aria-hidden="true" /></template>
    </CustomSignIn>
  </div>
</template>
