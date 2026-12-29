<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountConfig, AccountLabels, MailLink, AccountDeletionLabels } from '#ui/accounts'
import { useDeletionLink } from '#ui/accounts/deletion'
const props = defineProps<{
  config: AccountConfig
  labels: AccountLabels & { accountDeletion: AccountDeletionLabels }
  consequences: string
  link?: MailLink
}>()
const emit = defineEmits<{ deleted: [] }>()
const { email, status, phase, refusal, cleanupFailed, request } = useDeletionLink(
  props.config,
  props.link,
  () => props.labels,
  () => emit('deleted'),
)
const message = computed(
  () =>
    ({
      accepted: props.labels.accepted,
      invalid: props.labels.accountDeletion.invalid,
      retry: props.labels.error,
      pending: props.labels.pending,
      ready: refusal.value,
    })[phase.value],
)
</script>
<template>
  <div class="max-w-xl space-y-4">
    <h1 class="text-2xl font-semibold">{{ labels.accountDeletion.question }}</h1>
    <p ref="status" tabindex="-1" role="status">
      {{ message }}
      <span v-if="cleanupFailed">{{ labels.accountDeletion.cleanupFailed ?? labels.error }}</span>
    </p>
    <UiButton v-if="phase === 'retry'" @click="request()">{{ labels.retry }}</UiButton>
    <template v-if="email"
      ><p class="break-all">{{ email }}</p>
      <p>{{ consequences }}</p>
      <UiButton variant="destructive" :disabled="phase !== 'ready'" @click="request(true)">{{
        labels.accountDeletion.confirm
      }}</UiButton></template
    >
  </div>
</template>
