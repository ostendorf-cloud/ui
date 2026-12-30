<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { providerAccountUrl, type Schema } from '#ui/accounts'
const props = defineProps<{
  identities: Schema['LinkedIdentity'][]
  unknownProvider: string
  manage?: string
}>()
const linked = computed(() =>
  props.identities.map((identity) => {
    const name = identity.provider?.display_name ?? props.unknownProvider
    return {
      name,
      email: identity.email,
      url: props.manage ? providerAccountUrl(identity.account_url) : undefined,
      label: props.manage?.includes('{provider}')
        ? props.manage.replace('{provider}', () => name)
        : [props.manage, name].filter(Boolean).join(' '),
    }
  }),
)
</script>
<template>
  <ul v-if="linked.length" data-ui-account-part="linked sign-ins" class="grid gap-1">
    <li v-for="(identity, i) in linked" :key="i" class="wrap-anywhere">
      {{ identity.name }} {{ identity.email }}
      <UiButton
        v-if="identity.url"
        as-child
        variant="link"
        class="h-auto min-h-10 whitespace-normal"
      >
        <a :href="identity.url" target="_blank" rel="noopener noreferrer">{{ identity.label }}</a>
      </UiButton>
    </li>
  </ul>
</template>
