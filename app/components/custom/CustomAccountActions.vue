<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { commandLabel } from '#ui/accounts/actions'
import type { AccountLabels, Command } from '#ui/accounts'
const props = defineProps<{
  commands: Command[]
  labels: AccountLabels
  pending: boolean
  signIn?: boolean
}>()
defineEmits<{ choose: [command: Command] }>()
const providers = computed(() => props.commands.filter((c) => c.action === 'provider'))
const passkey = computed(() => props.commands.find((c) => c.action === 'passkey'))
const mailRequest = computed(() =>
  props.signIn ? props.commands.find((c) => c.action === 'mailRequest') : undefined,
)
</script>
<template>
  <div class="flex flex-wrap gap-2">
    <UiButton
      v-for="(command, index) in commands.filter(
        (c) => c.action !== 'provider' && c.action !== 'passkey' && c !== mailRequest,
      )"
      :key="command.action + index"
      class="h-auto min-h-10 max-w-full whitespace-normal"
      :disabled="pending"
      :variant="
        command.action === 'deletion'
          ? 'destructive'
          : command.action === 'login'
            ? 'default'
            : 'outline'
      "
      @click="$emit('choose', command)"
    >
      <CustomProviderLogo v-if="command.action === 'link_oidc'" :kind="command.kind" />
      {{ commandLabel(labels, command.action)
      }}<span v-if="command.detail" class="break-all"
        ><slot name="detail" :command="command">{{ command.detail }}</slot></span
      >
    </UiButton>
    <CustomSignInButtons
      v-if="providers.length || passkey || mailRequest"
      :providers="providers.map((c) => ({ id: c.target!, name: c.detail!, kind: c.kind }))"
      :label="labels.provider"
      :disabled="pending"
      :passkey-label="passkey ? labels.passkey : undefined"
      :mail-request-label="mailRequest ? commandLabel(labels, 'mailRequest') : undefined"
      @choose="
        (id) =>
          $emit(
            'choose',
            providers.find((c) => c.target === id)!,
          )
      "
      @passkey="$emit('choose', passkey!)"
      @mail-request="$emit('choose', mailRequest!)"
    />
  </div>
</template>
