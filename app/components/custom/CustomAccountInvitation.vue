<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountLabels, AccountState } from '#ui/accounts'
const props = defineProps<{ labels: AccountLabels; state: AccountState; destination?: string }>()
defineEmits<{ switchAccount: [] }>()
const l = computed(() => props.labels.invitations!)
const status = ref<HTMLElement>()
const confirmationForm = ref<HTMLFormElement>()
async function change(action: 'accept' | 'request' | 'apply' | 'retry') {
  await props.state.invitationAction(action, action === 'apply' ? proof.value : undefined)
  await nextTick()
  if (document.activeElement !== document.body) return
  const input = action === 'request' && confirmationForm.value?.querySelector('input')
  if (input) input.focus()
  else status.value?.focus()
}
const proof = ref('')
const id = useId()
const preview = computed(() => props.state.preview)
watch(preview, () => {
  proof.value = ''
})
</script>
<template>
  <div
    v-if="preview || state.invitationFailed || state.confirmation"
    class="grid min-w-0 gap-2 break-words"
  >
    <template v-if="state.confirmation">
      <UiLabel :for="id">{{ l.paste }}</UiLabel>
      <UiInput :id="id" readonly :model-value="state.confirmation" />
    </template>
    <template v-if="state.invitationFailed">
      <p ref="status" role="alert" tabindex="-1">{{ labels.error }}</p>
      <UiButton :disabled="state.pending" @click="change('retry')">{{ labels.retry }}</UiButton>
    </template>
    <template v-if="preview">
      <p ref="status" role="status" tabindex="-1">{{ l[preview.status] }}</p>
      <template v-if="['open', 'confirmation', 'mismatch'].includes(preview.status)">
        <p v-if="preview.inviter">{{ l.from }} {{ preview.inviter }}</p>
        <p v-if="destination">{{ l.destination }} {{ destination }}</p>
        <p v-if="preview.purpose">{{ l.purpose }} {{ preview.purpose }}</p>
        <p v-if="state.snapshot?.account">
          {{ labels.account }} {{ state.snapshot.account.email }}
        </p>
        <UiButton
          v-if="state.snapshot?.account && preview.status === 'open'"
          :disabled="state.pending"
          @click="change('accept')"
          >{{ l.accept }}</UiButton
        >
        <UiButton
          v-if="state.snapshot?.account"
          variant="outline"
          :disabled="state.pending"
          @click="$emit('switchAccount')"
          >{{ l.switchAccount }}</UiButton
        >
        <form
          v-if="state.canConfirm"
          ref="confirmationForm"
          class="grid gap-2"
          @submit.prevent="change('apply')"
        >
          <UiButton type="button" :disabled="state.pending" @click="change('request')">{{
            l.request
          }}</UiButton>
          <UiLabel :for="id">{{ l.proof }}</UiLabel>
          <UiInput :id="id" v-model="proof" autocomplete="off" type="password" required />
          <UiButton type="submit" :disabled="state.pending">{{ l.apply }}</UiButton>
        </form>
      </template>
    </template>
  </div>
</template>
