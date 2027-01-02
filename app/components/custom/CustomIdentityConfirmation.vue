<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Fingerprint } from '@lucide/vue'
import { DialogPortal, DialogOverlay, DialogContent } from 'reka-ui'
import type { IdentityConfirmationState, AccountLabels } from '#ui/accounts'
import { problemText } from '#ui/accounts/actions'
const props = defineProps<{ state: IdentityConfirmationState; labels: AccountLabels }>()
const id = useId()
const form = ref<HTMLFormElement>()
const password = ref('')
const code = ref('')
const recovery = ref(false)
const text = computed(() => props.labels.confirmation)
const again = computed(() => props.state.view === 'reauthenticate')
const explanation = computed(() =>
  again.value
    ? (text.value?.signInAgainText ??
      props.labels.problems.fresh_authentication_required ??
      props.labels.verify)
    : text.value?.text,
)
const choices = computed(() =>
  again.value
    ? []
    : props.state.choices.filter(
        (item) => item.id !== 'password' || props.state.view !== 'password',
      ),
)
function label(method: string, name = '') {
  if (method === 'password') return text.value?.password ?? props.labels.currentPassword
  if (method === 'passkey') return text.value?.passkey ?? props.labels.passkey
  return text.value?.provider.replace('{provider}', () => name) ?? name
}
const submitLabel = computed(() => {
  if (again.value) return text.value?.signInAgain ?? props.labels.login
  return props.state.view === 'password' ? label('password') : props.labels.verify
})
function reset() {
  password.value = ''
  code.value = ''
  recovery.value = false
}
function focus() {
  form.value?.querySelector<HTMLElement>('input:enabled,button:enabled')?.focus()
}
watch(
  () => props.state.open,
  (open) => {
    reset()
    if (open) recovery.value = !!props.state.recovery
  },
)
watch(
  () => [props.state.view, props.state.pending],
  () => {
    if (!props.state.pending) focus()
  },
  { flush: 'post' },
)
let previous: HTMLElement | null
function open() {
  previous = document.activeElement as HTMLElement
  focus()
}
function close() {
  if (previous !== document.body) previous?.focus()
  previous = null
}
function switchCode() {
  recovery.value = !recovery.value
  code.value = ''
  nextTick(() => document.getElementById(id + 'code')?.focus())
}
function confirm(method: string) {
  if (props.state.pending) return
  void props.state.confirm(method, {
    currentPassword: password.value,
    ...(recovery.value ? { recovery: code.value } : { otp: code.value }),
  })
  reset()
}
</script>
<template>
  <UiDialog :open="state.open" @update:open="!$event && state.dismiss()">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-[70] bg-overlay" />
      <DialogContent
        class="fixed top-1/2 left-1/2 z-[70] max-h-[calc(100dvh-32px)] w-[400px] max-w-[calc(100%-32px)] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-[14px] border bg-popover p-6 text-popover-foreground"
        @open-auto-focus.prevent="open"
        @close-auto-focus.prevent="close"
      >
        <div class="flex items-center gap-3">
          <div
            class="grid size-11 shrink-0 place-items-center rounded-[10px] bg-primary/18 text-primary"
          >
            <Fingerprint class="size-5" aria-hidden="true" />
          </div>
          <UiDialogTitle class="text-[17px] leading-[1.45]">{{
            text?.title ?? labels.verify
          }}</UiDialogTitle>
        </div>
        <UiDialogDescription
          :class="explanation ? 'mt-[14px] mb-[18px] text-[13px] leading-[1.45]' : 'sr-only'"
          >{{ explanation || labels.verify }}</UiDialogDescription
        >
        <form
          ref="form"
          class="grid gap-2.5 [&_button]:min-h-11 md:[&_button]:min-h-9"
          :class="{ 'mt-4': !explanation }"
          @submit.stop.prevent="confirm(state.view)"
        >
          <template v-if="state.view !== 'choices'">
            <template v-if="state.view === 'password'">
              <UiLabel :for="id + 'password'">{{ labels.currentPassword }}</UiLabel>
              <UiInput
                :id="id + 'password'"
                v-model="password"
                :aria-describedby="id"
                type="password"
                autocomplete="current-password"
                required
                :disabled="state.pending"
              />
            </template>
            <template v-if="state.totp && !again">
              <UiLabel :for="id + 'code'">{{ recovery ? labels.recovery : labels.otp }}</UiLabel>
              <UiInput
                :id="id + 'code'"
                v-model="code"
                :aria-describedby="id"
                :inputmode="recovery ? 'text' : 'numeric'"
                autocomplete="one-time-code"
                required
                :disabled="state.pending"
              />
              <UiButton
                type="button"
                variant="outline"
                :disabled="state.pending"
                @click="switchCode"
                >{{ recovery ? labels.otp : labels.recovery }}</UiButton
              >
            </template>
            <UiButton type="submit" :disabled="state.pending">{{ submitLabel }}</UiButton>
          </template>
          <UiButton
            v-for="(item, index) in choices"
            :key="item.id"
            class="h-auto min-w-0 py-[7px] whitespace-normal wrap-anywhere"
            type="button"
            :disabled="state.pending"
            :variant="index === 0 && state.view === 'choices' ? 'default' : 'outline'"
            @click="confirm(item.id)"
            >{{ label(item.id, item.label) }}</UiButton
          >
          <p :id="id" role="status" class="empty:sr-only">
            {{
              state.pending
                ? labels.pending
                : state.problem
                  ? problemText(labels, state.problem)
                  : ''
            }}
          </p>
        </form>
        <CustomDialogClose
          :label="labels.cancel"
          class="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:right-4"
        />
      </DialogContent>
    </DialogPortal>
  </UiDialog>
</template>
