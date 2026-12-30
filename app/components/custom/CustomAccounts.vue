<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { settingsActive } from '#ui/settings/panel'
import {
  useAccounts,
  type AccountConfig,
  type AccountState,
  type InvitationManager,
  type Schema,
  type AccountActions,
  type AccountLabels,
  type Command,
  type ProfileAccount,
  type MailLink,
  type ProviderReturn,
} from '#ui/accounts'
defineSlots<{
  logo?(): unknown
  'deletion-export'?(): unknown
  invitation?(props: { invitation: Schema['InvitationMetadata'] }): unknown
}>()
const props = defineProps<{
  signIn?: { heading?: string; divider?: string; legal?: { href: string; label: string }[] }
  config: AccountConfig
  state?: AccountState
  deletion?: { consequences: string; blocked?: string }
  actions?: AccountActions
  labels: AccountLabels
  locale: string
  locales: { code: string; name: string }[]
  manager?: InvitationManager
  destination?: string
  mail?: MailLink
  providerReturn?: ProviderReturn
}>()
const emit = defineEmits<{
  navigate: []
  locale: [code: string]
  account: [value?: ProfileAccount]
  profile: [value: ProfileAccount]
  logoutAll: []
}>()
// In a hidden settings group the menu closes. The dialog returns with the group:
// its fields are empty then, a one-time code or key is still there.
const settings = inject(settingsActive, undefined)
const active = settings ?? computed(() => true)
const state =
  props.state ??
  useAccounts(
    props.config,
    () => props.labels,
    () => props.actions ?? {},
    props.mail,
    props.providerReturn,
    () => props.locale,
  )
watch(
  () => state.snapshot?.account,
  (value, previous) => {
    if (value?.id !== previous?.id) emit('account', value)
    else if (
      value &&
      (value.displayName !== previous?.displayName ||
        value.firstName !== previous?.firstName ||
        value.lastName !== previous?.lastName ||
        value.pictureVersion !== previous?.pictureVersion)
    )
      emit('profile', value)
  },
)
watch(
  () => state.logoutAllCount,
  () => emit('logoutAll'),
)
const oneTimeValue = computed(() => state.result.secret ?? state.result.codes?.join('\n'))
const keys = computed(() =>
  state.choices.filter((c) => c.action === 'create_api_key' || c.action === 'revoke'),
)
const deletionCommands = computed(() => state.choices.filter((c) => c.action === 'deletion'))
const main = computed(() =>
  state.choices.filter(
    (c) => !['logout', 'create_api_key', 'revoke', 'deletion'].includes(c.action),
  ),
)
const root = ref<HTMLElement>()
const status = ref<HTMLElement>()
const settledAccountId = computed<string | undefined>((previous) =>
  state.pending ? previous : state.snapshot?.account?.id,
)
watch(
  settledAccountId,
  (id, previous) => {
    if (previous && id !== previous && state.message) status.value?.focus()
  },
  { flush: 'post' },
)
let trigger: HTMLElement | null = null
function choose(command: Command) {
  trigger = document.activeElement as HTMLElement
  state.choose(command)
}
function restore(event: Event) {
  event.preventDefault()
  if (trigger?.isConnected) trigger.focus()
  else root.value?.focus()
}
function logout() {
  const command = state.choices.find((c) => c.action === 'logout')
  if (command) state.choose(command)
}
</script>
<template>
  <CustomSignIn
    v-if="
      state.loginReturn ||
      (state.returning && !state.selected && !oneTimeValue && (state.pending || state.failed)) ||
      (!state.snapshot?.account && !oneTimeValue && !state.selected?.proof && !state.closed)
    "
    :key="String(active)"
    v-bind="signIn"
    :state="state"
    :labels="labels"
    :destination="destination"
    ><template #logo><slot name="logo" /></template
  ></CustomSignIn>
  <section
    v-else
    ref="root"
    tabindex="-1"
    class="grid min-w-0 max-w-xl gap-4 rounded-lg border p-4"
    :aria-label="labels.account"
  >
    <div class="flex flex-wrap items-center justify-between gap-2" :class="{ 'pr-12': settings }">
      <h2 class="text-lg font-medium">{{ labels.account }}</h2>
      <CustomAccountProfile
        :key="String(active)"
        :labels="labels"
        :email="state.snapshot?.account?.email"
        :account-id="labels.editor ? state.snapshot?.account?.id : undefined"
        :display-name="state.snapshot?.account?.displayName"
        :first-name="state.snapshot?.account?.firstName"
        :last-name="state.snapshot?.account?.lastName"
        :picture-url="state.snapshot?.account?.pictureUrl"
        :pending="state.pending"
        :locale="locale"
        :locales="locales"
        @navigate="emit('navigate')"
        @locale="emit('locale', $event)"
        @logout="logout"
      />
    </div>
    <p ref="status" role="status" tabindex="-1">{{ state.deletionMessage ? '' : state.message }}</p>
    <UiButton
      v-if="state.returning && !state.pending && !state.selected && !oneTimeValue"
      @click="state.dismiss"
      >{{ labels.dismiss }}</UiButton
    >
    <UiButton v-if="!state.closed && !state.snapshot && !state.pending" @click="state.reload">{{
      labels.retry
    }}</UiButton>
    <template v-if="state.snapshot">
      <CustomAccountInvitation
        v-if="labels.invitations"
        :labels="labels"
        :state="state"
        :destination="destination"
        @switch-account="logout"
      />
      <template v-if="state.snapshot.methods">
        <CustomAccountInvitations
          v-if="manager && labels.invitations && state.snapshot.account && !state.returning"
          :key="state.snapshot.account.id"
          :config="config"
          :labels="labels"
          :manager="manager"
          :locale="locale"
          @lost="state.lost"
        >
          <template #invitation="{ invitation }">
            <slot name="invitation" :invitation="invitation" />
          </template>
        </CustomAccountInvitations>
        <template v-if="labels.editor && state.snapshot.account && !state.returning">
          <h3 class="font-medium">{{ labels.profile }}</h3>
          <CustomProfileEditor
            :key="state.snapshot.account.id"
            :account="state.snapshot.account"
            :state="state"
            :labels="labels.editor"
            :cancel="labels.cancel"
          />
        </template>
        <h3 class="font-medium">{{ labels.security }}</h3>
        <p v-if="state.snapshot.methods.totp_enabled">
          {{ labels.remaining }} {{ state.snapshot.methods.recovery_codes_remaining }}
        </p>
        <CustomAccountProviders
          :identities="state.snapshot.methods.identities.items"
          :unknown-provider="labels.unknownProvider"
          :manage="labels.manageProvider"
        />
        <p v-if="state.snapshot.offered.passkey && !state.snapshot.passkeys.length">
          {{ labels.emptyPasskeys }}
        </p>
      </template>
      <CustomAccountActions
        :commands="main"
        :labels="labels"
        :pending="state.pending"
        @choose="choose"
      />
      <CustomAccountSessions
        v-if="
          active && state.snapshot.account && !state.returning && state.sessions && labels.sessions
        "
        :key="state.snapshot.account.id"
        :state="state"
        :labels="labels.sessions"
        :locale="locale"
      />
      <template v-if="keys.length">
        <h3 class="font-medium">{{ labels.apiKeys }}</h3>
        <p v-if="!state.snapshot.keys.length">{{ labels.emptyKeys }}</p>
        <CustomAccountActions
          :commands="keys"
          :labels="labels"
          :pending="state.pending"
          @choose="choose"
        />
      </template>
      <CustomAccountActions
        v-if="!props.state && !labels.accountDeletion && deletionCommands.length"
        :commands="deletionCommands"
        :labels="labels"
        :pending="state.pending"
        @choose="choose"
      />
    </template>
    <CustomAccountDeletion
      v-if="!props.state && labels.accountDeletion"
      :state="state"
      :labels="labels"
      :locale="locale"
      :consequences="deletion?.consequences ?? labels.warning"
      :blocked="deletion?.blocked"
      ><template v-if="$slots['deletion-export']" #export><slot name="deletion-export" /></template
    ></CustomAccountDeletion>
    <UiDialog
      :open="
        active &&
        !(state.pending && state.selected?.action === 'link_oidc' && !state.verified) &&
        Boolean(
          (state.selected &&
            !(state.selected.action === 'deletion' && (props.state || labels.accountDeletion)) &&
            !['logout', 'mailLogin'].includes(state.selected.action)) ||
          state.result.codes ||
          state.result.secret,
        )
      "
      @update:open="!$event && state.dismiss()"
    >
      <CustomDialogContent
        class="max-h-[90dvh] overflow-y-auto"
        :close-label="labels.dismiss"
        @close-auto-focus="restore"
      >
        <CustomAccountForm
          v-if="state.selected"
          :key="state.selected.action"
          :command="state.selected"
          :state="state"
          :labels="labels"
          @submit="state.submit"
        />
        <template v-else-if="state.result.secret || state.result.codes">
          <UiDialogTitle>{{ state.result.secret ? labels.secret : labels.codes }}</UiDialogTitle>
          <UiDialogDescription class="break-all whitespace-pre-wrap">{{
            oneTimeValue
          }}</UiDialogDescription>
          <UiDialogClose as-child
            ><UiButton>{{ labels.dismiss }}</UiButton></UiDialogClose
          >
        </template>
      </CustomDialogContent>
    </UiDialog>
  </section>
</template>
