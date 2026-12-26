<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { Operator } from '#ui/operator'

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
const operator = computed(() => (missing.value ? { ...complete, email: '' } : complete))
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center gap-3">
      <CustomLanguageSwitch v-model="locale" label="Language" :locales="locales" />
      <UiButton variant="outline" :aria-pressed="missing" @click="missing = !missing">
        Email missing
      </UiButton>
    </div>
    <CustomLegalPage
      title="Privacy"
      :locale="locale"
      :operator="operator"
      missing-label="This installation names no operator."
      german-to="/legal"
    >
      <LegalHosting :locale="locale" self-hosting="on" />
      <LegalController :locale="locale" :operator="operator" />
      <LegalRights :locale="locale" />
      <LegalEncryption :locale="locale" />
      <LegalLocalStorage :locale="locale" />
      <LegalServerLogs :locale="locale" self-hosting="on" />
      <LegalContact :locale="locale" />
    </CustomLegalPage>
  </div>
</template>
