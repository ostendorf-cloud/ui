<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountLabels, AccountState } from '#ui/accounts'
import { commandText } from '#ui/accounts/actions'
import type { Values } from '#ui/accounts/operations'
const props = defineProps<{
  state: AccountState
  labels: AccountLabels
  destination?: string
  primary?: boolean
  heading?: string
  divider?: string
  legal?: { href: string; label: string }[]
}>()
const find = (action: string) => props.state.choices.find((c) => c.action === action)
const login = computed(() => (props.state.mobile ? undefined : find('login')))
const signup = computed(() => find('signup'))
const reset = computed(() => find('resetRequest'))
const selected = computed(() => props.state.selected)
const step = computed(() =>
  selected.value && !['provider', 'passkey', 'mailLogin', 'login'].includes(selected.value.action)
    ? selected.value
    : undefined,
)
const methods = computed(() =>
  props.state.choices.filter((c) => ['passkey', 'mailRequest', 'provider'].includes(c.action)),
)
const extra = computed(() =>
  props.state.choices.filter(
    (c) =>
      !methods.value.includes(c) &&
      c !== login.value &&
      !(login.value && c === reset.value) &&
      c.action !== 'signup',
  ),
)
const root = ref<HTMLElement>()
watch(
  step,
  (value, old) => {
    if (!value && old && !props.state.pending) {
      const name = commandText(props.labels, old)
      Array.from(root.value?.querySelectorAll('button') ?? [])
        .find((button) => button.textContent?.trim() === name)
        ?.focus()
    }
  },
  { flush: 'post' },
)
function submit(values: Values) {
  if (step.value) void props.state.submit(values)
  else props.state.login(values)
}
function focusMessage() {
  if (props.state.message && !props.state.pending && document.activeElement === document.body)
    root.value?.querySelector<HTMLElement>('[role=status]')?.focus()
}
onMounted(focusMessage)
watch(() => props.state.message, focusMessage, { flush: 'post' })
</script>
<template>
  <section
    v-if="
      state.loginReturn ||
      (state.returning && !state.selected && (state.pending || state.failed)) ||
      (!state.snapshot?.account && !state.selected?.proof && !state.closed)
    "
    ref="root"
    class="mx-auto grid w-full max-w-sm min-w-0 gap-5"
    :aria-label="labels.account"
  >
    <template v-if="state.returning && !step">
      <p role="status" tabindex="-1">{{ state.message }}</p>
      <UiButton v-if="!state.pending" @click="state.retryReturn">{{ labels.retry }}</UiButton>
    </template>
    <template v-else>
      <header class="grid justify-items-center gap-3 text-center">
        <slot name="logo" />
        <component :is="primary ? 'h1' : 'h2'" class="text-2xl font-semibold tracking-tight">{{
          step ? commandText(labels, step) : heading || labels.login
        }}</component>
      </header>
      <CustomAccountInvitation
        v-if="labels.invitations && state.snapshot && !state.returning"
        :labels="labels"
        :state="state"
        :destination="destination"
      />
      <CustomAccountForm
        v-if="step || login"
        :key="step?.action ?? 'login'"
        inline
        :command="(step || login)!"
        :labels="labels"
        :state="state"
        @submit="submit"
        @keydown.esc="step && state.dismiss()"
      >
        <template #reset
          ><button
            v-if="reset"
            type="button"
            class="text-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            :disabled="state.pending"
            @click="state.choose(reset)"
          >
            {{ labels.resetRequest }}
          </button></template
        >
      </CustomAccountForm>
      <p v-else-if="state.message" role="status" tabindex="-1">{{ state.message }}</p>
      <template v-if="!step">
        <UiButton v-if="!state.closed && !state.snapshot && !state.pending" @click="state.reload">{{
          labels.retry
        }}</UiButton>
        <div
          v-if="login && methods.length && divider"
          class="flex items-center gap-3 text-sm text-muted-foreground"
        >
          <span class="grow border-t" />{{ divider }}<span class="grow border-t" />
        </div>
        <CustomAccountActions
          v-if="methods.length"
          sign-in
          :commands="methods"
          :labels="labels"
          :pending="state.pending"
          @choose="state.choose"
        />
        <CustomAccountActions
          v-if="extra.length"
          :commands="extra"
          :labels="labels"
          :pending="state.pending"
          @choose="state.choose"
        />
        <p
          v-if="
            labels.access &&
            state.snapshot?.offered.signup_mode &&
            state.snapshot.offered.signup_mode !== 'open' &&
            !state.combined
          "
          class="text-center text-sm text-muted-foreground"
        >
          {{ labels.access[state.snapshot.offered.signup_mode] }}
        </p>
        <UiButton
          v-if="signup"
          type="button"
          variant="link"
          :disabled="state.pending"
          @click="state.choose(signup)"
          >{{ labels.signup }}</UiButton
        >
      </template>
      <footer
        v-if="legal?.length"
        class="flex flex-wrap justify-center gap-4 text-xs text-muted-foreground"
      >
        <a
          v-for="item in legal"
          :key="item.href"
          class="underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
          :href="item.href"
          >{{ item.label }}</a
        >
      </footer>
    </template>
  </section>
</template>
