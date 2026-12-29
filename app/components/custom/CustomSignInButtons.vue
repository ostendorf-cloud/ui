<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Fingerprint } from '@lucide/vue'
const props = defineProps<{
  providers: { id: string; name: string; kind?: string }[]
  label: string
  passkeyLabel?: string
  disabled?: boolean
}>()
defineEmits<{ choose: [id: string]; passkey: [] }>()
const buttons = computed(() =>
  props.providers.map((p) => ({
    ...p,
    text: props.label.includes('{provider}')
      ? props.label.replace('{provider}', () => p.name)
      : props.label + ' ' + p.name,
  })),
)
</script>
<template>
  <div class="grid w-full min-w-0 auto-rows-fr gap-2">
    <UiButton
      v-if="passkeyLabel"
      type="button"
      variant="outline"
      class="h-full min-h-10 justify-start gap-2.5 px-3 text-left whitespace-normal"
      :disabled="disabled"
      @click="$emit('passkey')"
      ><Fingerprint class="size-5" />{{ passkeyLabel }}</UiButton
    >
    <UiButton
      v-for="p in buttons"
      :key="p.id"
      type="button"
      :disabled="disabled"
      :variant="p.kind === 'google' || p.kind === 'microsoft' ? 'ghost' : 'outline'"
      class="h-full min-h-10 w-full min-w-0 justify-start gap-2.5 px-3 text-left whitespace-normal"
      :class="{
        'border border-border-sign-in-google bg-sign-in-google text-sign-in-google-foreground hover:bg-sign-in-google hover:text-sign-in-google-foreground hover:shadow-md dark:hover:bg-sign-in-google':
          p.kind === 'google',
        'border border-border-sign-in-microsoft bg-sign-in-microsoft text-sign-in-microsoft-foreground hover:bg-sign-in-microsoft hover:text-sign-in-microsoft-foreground hover:shadow-md dark:hover:bg-sign-in-microsoft':
          p.kind === 'microsoft',
      }"
      @click="$emit('choose', p.id)"
    >
      <CustomProviderLogo :kind="p.kind" /><span class="[overflow-wrap:anywhere]">{{
        p.text
      }}</span></UiButton
    >
  </div>
</template>
