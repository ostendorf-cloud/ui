<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountLabels, AccountState } from '#ui/accounts'
import { providerPlaceholder } from '#ui/sign-in'

type Accounts = {
  state: AccountState
  labels: AccountLabels
  destination?: string
  divider?: string
  heading?: string
  provider?: never
  buttonLabel?: never
  busy?: never
}
type Single = {
  provider: { id: string; kind?: string }
  heading: string
  buttonLabel: string
  busy?: boolean
  state?: never
  labels?: never
  destination?: never
  divider?: never
}
const props = defineProps<
  (Accounts | Single) & {
    primary?: boolean
    legal?: { href: string; label: string }[]
  }
>()
const emit = defineEmits<{ choose: [id: string] }>()
</script>
<template>
  <CustomSignInFrame
    v-if="props.provider"
    :label="props.heading"
    :heading="props.heading"
    :primary="primary"
    :legal="legal"
  >
    <template #logo><slot name="logo" /></template>
    <CustomSignInButtons
      :providers="[{ ...props.provider, name: props.buttonLabel }]"
      :label="providerPlaceholder"
      :disabled="props.busy"
      @choose="emit('choose', $event)"
    />
  </CustomSignInFrame>
  <CustomSignInAccounts
    v-else-if="props.state && props.labels"
    :state="props.state"
    :labels="props.labels"
    :heading="heading"
    :divider="divider"
    :destination="destination"
    :primary="primary"
    :legal="legal"
  >
    <template #logo><slot name="logo" /></template>
  </CustomSignInAccounts>
</template>
