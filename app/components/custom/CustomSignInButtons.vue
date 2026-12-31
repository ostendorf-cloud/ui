<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Fingerprint, Mail } from '@lucide/vue'
import { providerPlaceholder } from '#ui/sign-in'
const props = defineProps<{
  providers: { id: string; name: string; kind?: string }[]
  label: string
  passkeyLabel?: string
  mailRequestLabel?: string
  disabled?: boolean
}>()
const emit = defineEmits<{ choose: [id: string]; passkey: []; mailRequest: [] }>()
const buttons = computed(() => [
  ...(props.passkeyLabel
    ? [
        {
          key: 'passkey',
          text: props.passkeyLabel,
          icon: Fingerprint,
          choose: () => emit('passkey'),
        },
      ]
    : []),
  ...(props.mailRequestLabel
    ? [{ key: 'mail', text: props.mailRequestLabel, icon: Mail, choose: () => emit('mailRequest') }]
    : []),
  ...props.providers.map((provider) => ({
    key: 'provider:' + provider.id,
    kind: provider.kind,
    text: props.label.includes(providerPlaceholder)
      ? props.label.replace(providerPlaceholder, () => provider.name)
      : props.label + ' ' + provider.name,
    choose: () => emit('choose', provider.id),
  })),
])
</script>
<template>
  <div class="grid w-full min-w-0 auto-rows-fr gap-2">
    <UiButton
      v-for="button in buttons"
      :key="button.key"
      type="button"
      variant="outline"
      class="h-full min-h-10 w-full min-w-0 justify-start gap-3 border-input px-3 text-left whitespace-normal"
      :disabled="disabled"
      @click="button.choose"
    >
      <component :is="button.icon" v-if="'icon' in button" class="size-5" aria-hidden="true" />
      <CustomProviderLogo v-else :kind="button.kind" />
      <span class="[overflow-wrap:anywhere]">{{ button.text }}</span>
    </UiButton>
  </div>
</template>
