<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import english from '#ui/accounts/settings.en-US.json'
import german from '#ui/accounts/settings.de-DE.json'
import { settingsActive } from '#ui/settings/panel'
import {
  useAccounts,
  providerAccountUrl,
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
const rowLabels = computed(() => (/^de(?:-|$)/i.test(props.locale) ? german : english))
const methods = computed(() => state.snapshot?.methods)
const summaryRows = computed(() => {
  const m = methods.value
  if (!m) return []
  const l = rowLabels.value
  const labels = props.labels
  const command = (action: Command['action']) => main.value.find((c) => c.action === action)
  return [
    {
      label: labels.password,
      state: m.password_set ? l.passwordSet : l.passwordMissing,
      action: m.password_set ? labels.change_password : l.setPassword,
      command: command('change_password'),
    },
    {
      label: l.twoFactor,
      state: m.totp_enabled ? l.enabled : l.disabled,
      action: m.totp_enabled ? labels.disable_totp : labels.setup_totp,
      command: command(m.totp_enabled ? 'disable_totp' : 'setup_totp'),
    },
    ...(m.totp_enabled
      ? [
          {
            label: l.recoveryCodes,
            state: labels.remaining + ' ' + m.recovery_codes_remaining.toLocaleString(props.locale),
            action: labels.regenerate_codes,
            command: command('regenerate_codes'),
          },
        ]
      : []),
    ...(m.totp_enabled && command('setup_totp')
      ? [
          {
            label: l.authenticator,
            state: undefined,
            action: l.replaceAuthenticator,
            command: command('setup_totp'),
          },
        ]
      : []),
    ...(command('sendMail')
      ? [
          {
            label: l.emailConfirmation,
            state: state.snapshot?.account?.email,
            action: labels.sendMail,
            command: command('sendMail'),
          },
        ]
      : []),
  ]
})
const passkeys = computed(() =>
  (state.snapshot?.passkeys ?? []).map((key, index) => {
    const name =
      'name' in key && typeof key.name === 'string' && key.name.trim()
        ? key.name.trim()
        : rowLabels.value.passkey.replace('{number}', (index + 1).toLocaleString(props.locale))
    const date = new Date(key.created_at)
    return {
      id: key.id,
      name,
      added: Number.isFinite(date.getTime())
        ? rowLabels.value.added.replace(
            '{date}',
            date.toLocaleDateString(props.locale, { dateStyle: 'medium' }),
          )
        : undefined,
      command: main.value.find((c) => c.action === 'remove_passkey' && c.target === key.id),
    }
  }),
)
const addPasskey = computed(() => main.value.find((c) => c.action === 'register_passkey'))
const linkedProviders = computed(() =>
  (methods.value?.identities.items ?? []).map((identity) => {
    const name = identity.provider?.display_name ?? props.labels.unknownProvider
    const manage = props.labels.manageProvider
    return {
      name,
      identity,
      url: manage ? providerAccountUrl(identity.account_url) : undefined,
      manageLabel: manage?.includes('{provider}')
        ? manage.replace('{provider}', () => name)
        : [manage, name].filter(Boolean).join(' '),
      command: main.value.find(
        (c) =>
          c.action === 'unlink_oidc' &&
          c.target === identity.provider?.id &&
          c.subject === identity.subject &&
          c.issuer === identity.issuer,
      ),
    }
  }),
)
const providerLinks = computed(() =>
  main.value
    .filter((c) => c.action === 'link_oidc')
    .map((command) => ({
      command,
      linked: linkedProviders.value.some(
        ({ identity }) => identity.provider?.id === command.target,
      ),
    })),
)
const otherCommands = computed(() =>
  main.value.filter(
    (c) =>
      ![
        'change_password',
        'setup_totp',
        'disable_totp',
        'regenerate_codes',
        'sendMail',
        'register_passkey',
        'remove_passkey',
        'link_oidc',
        'unlink_oidc',
      ].includes(c.action),
  ),
)
const dialogCommand = computed(() => {
  const command = state.selected
  if (!settings || !command) return command
  if (command.action === 'remove_passkey')
    return { ...command, detail: passkeys.value.find((key) => key.id === command.target)?.name }
  if (command.action === 'unlink_oidc') {
    const provider = linkedProviders.value.find(
      ({ identity }) =>
        identity.provider?.id === command.target &&
        identity.issuer === command.issuer &&
        identity.subject === command.subject,
    )
    return {
      ...command,
      detail: [provider?.name, provider?.identity.email].filter(Boolean).join(' · '),
    }
  }
  return command
})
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
    :data-layout-card="settings ? '' : undefined"
    :data-ui-account-part="
      state.snapshot?.account && !state.returning ? 'account management' : undefined
    "
    tabindex="-1"
    class="grid min-w-0 gap-4"
    :class="
      settings
        ? 'rounded-xl bg-card px-6 py-6 text-card-foreground border shadow-sm [overflow-wrap:anywhere] @4xl/page-frame:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @4xl/page-frame:gap-x-6 @4xl/page-frame:[&>*:not(:first-child)]:col-start-2 @4xl/page-frame:[&>*:not(:first-child)]:w-[calc(100%-3.5rem)] @4xl/page-frame:[&>*:not(:first-child)]:mr-10 @4xl/page-frame:[&>*:not(:first-child)]:ml-4 max-w-full [&>*:not(:first-child)]:max-w-[42.5rem] [&>*:not(:first-child)]:w-full'
        : 'max-w-xl rounded-lg border p-4'
    "
    :aria-label="labels.account"
  >
    <div class="flex flex-wrap items-center justify-between gap-2" :class="{ 'pr-12': settings }">
      <h2 class="text-lg" :class="settings ? 'font-semibold' : 'font-medium'">
        {{ labels.account }}
      </h2>
      <CustomAccountProfile
        v-if="!settings"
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
    <p
      v-show="!settings || (state.message && !state.deletionMessage)"
      ref="status"
      role="status"
      tabindex="-1"
    >
      {{ state.deletionMessage ? '' : state.message }}
    </p>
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
        <template v-if="settings">
          <ul class="divide-y border-y">
            <li
              v-for="row in summaryRows"
              :key="row.label"
              class="grid grid-cols-[minmax(0,1fr)_fit-content(48%)] items-center gap-4 py-3"
            >
              <div>
                <p class="font-medium">{{ row.label }}</p>
                <p v-if="row.state" class="text-sm text-muted-foreground">{{ row.state }}</p>
              </div>
              <UiButton
                v-if="row.command"
                class="h-auto min-h-9 justify-self-end whitespace-normal"
                variant="outline"
                :disabled="state.pending"
                @click="choose(row.command)"
                >{{ row.action }}</UiButton
              >
            </li>
          </ul>
          <div v-if="addPasskey || passkeys.length" class="space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="font-medium">{{ rowLabels.passkeys }}</h3>
              <UiButton
                v-if="addPasskey"
                class="h-auto min-h-9 max-w-full whitespace-normal"
                variant="outline"
                :disabled="state.pending"
                @click="choose(addPasskey)"
                >{{ labels.register_passkey }}</UiButton
              >
            </div>
            <p v-if="!passkeys.length" class="text-sm text-muted-foreground">
              {{ labels.emptyPasskeys }}
            </p>
            <ul v-else class="divide-y border-y">
              <li
                v-for="key in passkeys"
                :key="key.id"
                class="flex items-center justify-between gap-4 py-3"
              >
                <div class="min-w-0">
                  <p class="font-medium">{{ key.name }}</p>
                  <p v-if="key.added" class="text-sm text-muted-foreground">{{ key.added }}</p>
                </div>
                <UiButton
                  v-if="key.command"
                  class="h-auto min-h-9 max-w-1/2 shrink-0 whitespace-normal"
                  variant="outline"
                  :disabled="state.pending"
                  :aria-label="labels.remove_passkey + ' · ' + key.name"
                  @click="choose(key.command)"
                  >{{ rowLabels.remove }}</UiButton
                >
              </li>
            </ul>
          </div>
          <div v-if="linkedProviders.length || providerLinks.length" class="space-y-2">
            <h3 class="font-medium">{{ rowLabels.providers }}</h3>
            <ul class="divide-y border-y">
              <li
                v-for="provider in linkedProviders"
                :key="
                  JSON.stringify([
                    provider.identity.provider?.id,
                    provider.identity.issuer,
                    provider.identity.subject,
                  ])
                "
                class="flex items-center gap-3 py-3"
              >
                <CustomProviderLogo class="shrink-0" :kind="provider.identity.provider?.kind" />
                <div class="min-w-0 flex-1">
                  <p class="font-medium">{{ provider.name }}</p>
                  <p class="text-sm text-muted-foreground">
                    {{ provider.identity.email || rowLabels.linked }}
                  </p>
                  <a
                    v-if="provider.url"
                    :href="provider.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-sm underline focus-visible:outline-ring"
                    >{{ provider.manageLabel }}</a
                  >
                </div>
                <UiButton
                  v-if="provider.command"
                  class="h-auto min-h-9 max-w-1/2 shrink-0 whitespace-normal"
                  variant="outline"
                  :disabled="state.pending"
                  :aria-label="
                    labels.unlink_oidc +
                    ' · ' +
                    provider.name +
                    (provider.identity.email ? ' · ' + provider.identity.email : '')
                  "
                  @click="choose(provider.command)"
                  >{{ rowLabels.unlink }}</UiButton
                >
              </li>
              <li
                v-for="{ command, linked } in providerLinks"
                :key="command.target"
                class="flex items-center gap-3 py-3"
              >
                <CustomProviderLogo class="shrink-0" :kind="command.kind" />
                <div class="min-w-0 flex-1">
                  <p class="font-medium">{{ command.detail }}</p>
                  <p class="text-sm text-muted-foreground">
                    {{ linked ? rowLabels.linkAnother : rowLabels.unlinked }}
                  </p>
                </div>
                <UiButton
                  class="h-auto min-h-9 max-w-1/2 shrink-0 whitespace-normal"
                  variant="outline"
                  :disabled="state.pending"
                  :aria-label="labels.link_oidc + ' · ' + command.detail"
                  @click="choose(command)"
                  >{{ rowLabels.link }}</UiButton
                >
              </li>
            </ul>
          </div>
        </template>
        <template v-else>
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
      </template>
      <CustomAccountActions
        v-if="!settings || otherCommands.length"
        :commands="settings ? otherCommands : main"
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
          v-if="dialogCommand"
          :key="dialogCommand.action"
          :command="dialogCommand"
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
