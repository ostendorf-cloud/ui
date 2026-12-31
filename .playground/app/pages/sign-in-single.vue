<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Inbox } from '@lucide/vue'
const { query } = useRoute()
const de = query.locale === 'de-DE'
const kind = query.generic ? undefined : query.unknown ? 'other' : 'google'
const name = query.long
  ? 'Example International Organization for Research and Education'
  : kind === 'google'
    ? 'Google'
    : 'Example ID'
const label = query.generic
  ? de
    ? 'Anmelden'
    : 'Sign in'
  : de
    ? `Mit ${name} anmelden`
    : `Sign in with ${name}`
const count = ref(0)
const last = ref('')
function choose(id: string) {
  count.value++
  last.value = id
}
</script>
<template>
  <div class="mx-auto grid min-h-dvh max-w-[1280px] content-center gap-5 px-5 py-16">
    <CustomSignIn
      primary
      :provider="{ id: 'work', kind }"
      :busy="!!query.busy"
      :heading="de ? 'Bei Beispiel anmelden' : 'Sign in to Example'"
      :button-label="label"
      :legal="[
        { href: '/legal', label: de ? 'Datenschutz' : 'Privacy' },
        { href: '/legal#terms', label: de ? 'Bedingungen' : 'Terms' },
      ]"
      @choose="choose"
    >
      <template #logo><Inbox class="size-10" aria-hidden="true" /></template>
    </CustomSignIn>
    <output class="text-center text-sm text-muted-foreground"
      >{{ de ? 'Auswahl' : 'Selections' }}: {{ count }} · ID: {{ last || '–' }}</output
    >
  </div>
</template>
