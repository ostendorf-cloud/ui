<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountLabels, AccountState } from '#ui/accounts'
import { settingsActive } from '#ui/settings/panel'
const props = defineProps<{
  state: AccountState
  labels: AccountLabels
  locale: string
  consequences: string
  blocked?: string
}>()
const active = inject(
  settingsActive,
  computed(() => true),
)
const text = computed(() => props.labels.accountDeletion)
const command = computed(() => props.state.choices.find((c) => c.action === 'deletion'))
const waiting = computed(() => props.state.snapshot?.deletion?.pending)
const status = ref<HTMLElement>()
const trigger = ref<HTMLElement>()
const selected = computed(() =>
  props.state.selected?.action === 'deletion' ? props.state.selected : undefined,
)
watch(
  waiting,
  (value, old) => {
    if (old !== undefined && value !== old) status.value?.focus()
  },
  { flush: 'post' },
)
function restore(event: Event) {
  event.preventDefault()
  if (waiting.value || props.state.pending) status.value?.focus()
  else trigger.value?.querySelector('button')?.focus()
}
const message = computed(() =>
  waiting.value
    ? text.value?.sent.replace('{email}', () => props.state.snapshot?.account?.email ?? '')
    : props.blocked,
)
</script>
<template>
  <CustomSettingsCard
    v-if="text && (command || waiting)"
    data-ui-account-part="deletion"
    :title="labels.deletion"
    :description="text.hint"
  >
    <p ref="status" tabindex="-1" role="status">{{ message }} {{ state.deletionMessage }}</p>
    <UiButton v-if="waiting" :disabled="state.pending" @click="state.withdrawDeletion()">{{
      text.withdraw
    }}</UiButton>
    <div v-else-if="!blocked && command" ref="trigger" tabindex="-1">
      <UiButton variant="destructive" :disabled="state.pending" @click="state.choose(command)">{{
        labels.deletion
      }}</UiButton>
    </div>
    <UiDialog :open="active && !!selected && !blocked" @update:open="!$event && state.dismiss()">
      <CustomDialogContent
        class="max-h-[90dvh] overflow-y-auto"
        :close-label="labels.dismiss"
        @close-auto-focus="restore"
      >
        <CustomAccountForm
          v-if="selected"
          :state="state"
          :labels="labels"
          :command="selected"
          @submit="state.submit"
        >
          <p>{{ consequences }}</p>
          <template v-if="$slots.export"
            ><p>{{ text.exportHint }}</p>
            <slot name="export"
          /></template>
        </CustomAccountForm>
      </CustomDialogContent>
    </UiDialog>
  </CustomSettingsCard>
</template>
