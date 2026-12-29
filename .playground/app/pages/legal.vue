<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { mobilePrivacy } from '#ui/legal/text'
import type { Operator } from '#ui/operator'
const selection = ref('none')
const paragraphs = computed(() => {
  const words = mobilePrivacy[locale.value === 'de-DE' ? 'de-DE' : 'en-US']
  return selection.value === 'all'
    ? Object.values(words)
    : selection.value === 'local'
      ? [words.unlock, words.cache]
      : []
})

// Made-up values. A page has one h1, so the legal page with its own heading is shown once complete
// and once with a missing value, chosen with a button.
const locales = [
  { code: 'en-US', name: 'English' },
  { code: 'de-DE', name: 'Deutsch' },
]
const locale = ref('de-DE')
const complete: Operator = {
  name: 'Erika Beispiel',
  street: 'Beispielweg 1',
  postalCode: '12345',
  city: 'Beispielstadt',
  email: 'erika@example.com',
  country: 'Germany',
  phone: '+49 30 000000',
  representative: 'Max Beispiel',
  register: 'HRB 0000 Beispielstadt',
  vatId: 'DE000000000',
  contentResponsible: 'Mia Beispiel',
  dataProtection: 'Datenschutzteam',
}
const missing = ref(false)
const rented = ref(false)
const selfHosting = computed(() => (rented.value ? '' : 'on'))
const rentedServices = computed(() => (rented.value ? 'on' : ''))
// Longest number of days that a copy stays, only for the block on the copies.
const copies = ref(false)
const databaseBackupDays = computed(() => (copies.value ? '31' : ''))
const fileBackupDays = computed(() => (copies.value ? '32' : ''))
const fileLockDays = computed(() => (copies.value ? '4000' : ''))
const files = computed(() => (locale.value === 'de-DE' ? 'Belege und Logos' : 'receipts and logos'))
const operator = computed(() => (missing.value ? { ...complete, email: '' } : complete))
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center gap-3">
      <UiNativeSelect v-model="selection" aria-label="Mobile privacy">
        <option value="none">Web</option>
        <option value="local">Unlock and cache</option>
        <option value="all">All mobile sections</option>
      </UiNativeSelect>
      <CustomLanguageSwitch v-model="locale" label="Language" :locales="locales" />
      <UiButton variant="outline" :aria-pressed="missing" @click="missing = !missing">
        Email missing
      </UiButton>
      <UiButton variant="outline" :aria-pressed="rented" @click="rented = !rented">
        Rented server and Cloudflare
      </UiButton>
      <UiButton variant="outline" :aria-pressed="copies" @click="copies = !copies">
        Copies at Hetzner
      </UiButton>
    </div>
    <CustomLegalPage
      title="Privacy"
      :locale="locale"
      :operator="operator"
      missing-label="This installation names no operator."
      german-to="/legal"
    >
      <p v-for="paragraph in paragraphs" :key="paragraph" data-mobile-privacy>{{ paragraph }}</p>
      <section class="space-y-3">
        <h2 class="text-xl font-semibold">Model provider</h2>
        <h3>Legacy country</h3>
        <LegalModelProvider
          :locale="locale"
          name="Example Models"
          country="Switzerland"
          localized-country=""
        />
        <h3>Localized country</h3>
        <LegalModelProvider
          :locale="locale"
          name="Example Models"
          country=""
          :localized-country="locale === 'de-DE' ? 'Schweiz' : 'Switzerland'"
        />
        <h3>Shared model with localized country</h3>
        <LegalModelProvider
          :locale="locale"
          shared-model
          name="Example Models"
          country=""
          :localized-country="locale === 'de-DE' ? 'Schweiz' : 'Switzerland'"
        />
        <h3>Name only</h3>
        <LegalModelProvider
          :locale="locale"
          name="Example Models"
          country=""
          localized-country=""
        />
        <h3>Missing name with a country (no paragraph expected)</h3>
        <LegalModelProvider :locale="locale" name="" country="Switzerland" localized-country="" />
      </section>
      <LegalHosting
        :locale="locale"
        :self-hosting="selfHosting"
        :hetzner-hosting="rentedServices"
      />
      <LegalCloudflare :locale="locale" :cloudflare="rentedServices" />
      <LegalCopies
        :locale="locale"
        :database-backup-days="databaseBackupDays"
        :file-backup-days="fileBackupDays"
        :file-lock-days="fileLockDays"
        :files="files"
      />
      <LegalController :locale="locale" :operator="operator" />
      <LegalRights :locale="locale" />
      <LegalEncryption :locale="locale" :cloudflare="rentedServices" />
      <LegalLocalStorage :locale="locale" />
      <LegalServerLogs
        :locale="locale"
        :self-hosting="selfHosting"
        :hetzner-hosting="rentedServices"
      />
      <LegalContact :locale="locale" :hetzner-mail="rentedServices" />
    </CustomLegalPage>
  </div>
</template>
