<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ChartColumn, Folder, Globe, House, Moon, Wallet } from '@lucide/vue'
import { Primitive } from 'reka-ui'
import { accountPath, settingsPath, type AccountPanel } from '#ui/account-page'
import { accountDeletionLabels, useAccounts, type Command } from '#ui/accounts'
import english from '#ui/accounts/settings.en-US.json'
import german from '#ui/accounts/settings.de-DE.json'
import { profileName } from '#ui/accounts/actions'
import { settingsLabels } from '#ui/settings'
import { fixture } from '../accounts/fixture'
import { logoutOthersLabels, managementLabels } from '../accounts/labels'
import { menuLabels } from '../menu'

definePageMeta({
  alias: ['/profile'],
  middleware: (to) => {
    if (to.path === '/profile')
      return navigateTo({ path: '/account', query: to.query, hash: to.hash }, { replace: true })
  },
})
const route = useRoute()
const wrappedSwitch = computed(() => route.query.appearance === 'wrapped-switch')
const select = [
  '*:min-h-11 *:border *:border-input *:bg-background *:shadow-xs',
  "*:after:-mt-1 *:after:size-2 *:after:rotate-45 *:after:border-r-[1.5px] *:after:border-b-[1.5px] *:after:content-['']",
]
const menuDescriptions = {
  accountDescription: 'Profile, sign-in, devices, data',
  settingsDescription: 'AI, notifications, app options',
}
const sparse = computed(() => route.query.capabilities === 'profile')
const locale = ref('en-US')
const locales = [
  { code: 'en-US', name: 'English' },
  { code: 'de-DE', name: 'Deutsch' },
]
const settings = computed(() => settingsLabels[locale.value === 'de-DE' ? 'de-DE' : 'en-US'])
const labels = computed(() => ({
  ...managementLabels(locale.value),
  accountDeletion: accountDeletionLabels[locale.value === 'de-DE' ? 'de-DE' : 'en-US'],
}))
const example = route.query.capabilities === 'example'
const extras = ref(true)
const requests = ref<string[]>([])
const state = useAccounts(
  fixture(
    route.query.devices === 'retry'
      ? 'sessionsAccountRetry'
      : example
        ? 'sessionsAccountExample'
        : route.query.mail === 'rejected'
          ? 'sessionsAccountMailRejected'
          : 'sessionsAccount',
    requests.value,
  ),
  () => labels.value,
  () => ({ confirmationMail: !sparse.value }),
)
const mail = computed(() => state.choices.find((c) => c.action === 'sendMail'))
function detail(command: Command) {
  const snapshot = state.snapshot
  const rows = locale.value === 'de-DE' ? german : english
  if (command.action === 'remove_passkey') {
    const keys = snapshot?.passkeys ?? []
    const index = keys.findIndex((key) => key.id === command.target)
    const key = keys[index]
    if (!key) return
    const name =
      ('name' in key && typeof key.name === 'string' && key.name.trim()) ||
      rows.passkey.replace('{number}', (index + 1).toLocaleString(locale.value))
    const date = new Date(key.created_at)
    return Number.isFinite(date.getTime())
      ? [
          name,
          rows.added.replace(
            '{date}',
            date.toLocaleDateString(locale.value, { dateStyle: 'medium' }),
          ),
        ].join(' · ')
      : name
  }
  if (command.action === 'unlink_oidc') {
    const identities = snapshot?.methods?.identities.items ?? []
    const index = identities.findIndex(
      (i) =>
        i.provider?.id === command.target &&
        i.subject === command.subject &&
        i.issuer === command.issuer,
    )
    const identity = identities[index]
    if (!identity) return
    const number = rows.linkedSignIn.replace('{number}', (index + 1).toLocaleString(locale.value))
    const date = new Date(identity.linked_at)
    const linked = Number.isFinite(date.getTime())
      ? rows.linkedOn.replace(
          '{date}',
          date.toLocaleDateString(locale.value, { dateStyle: 'medium' }),
        )
      : undefined
    return [identity.provider?.display_name, identity.email, number, linked]
      .filter(Boolean)
      .join(' · ')
  }
  if (command.action === 'revoke') {
    const key = snapshot?.keys.find((k) => k.id === command.target)
    return [key?.name, key?.scope].filter(Boolean).join(' · ')
  }
  return command.detail
}
const selectedDetail = computed(() => state.selected && detail(state.selected))
const profile = computed(() => {
  const account = state.snapshot?.account
  return (
    account && {
      id: account.id,
      name: profileName(account),
      email: account.email,
      pictureUrl: account.pictureUrl,
    }
  )
})
const choices = {
  passkeys: ['register_passkey', 'remove_passkey'],
  password: ['change_password'],
  'second-factor': ['setup_totp', 'disable_totp', 'regenerate_codes'],
  'linked-sign-ins': ['link_oidc', 'unlink_oidc'],
  'api-keys': ['create_api_key', 'revoke'],
} as const satisfies Partial<Record<AccountPanel, readonly Command['action'][]>>
type CommandPanel = keyof typeof choices
const commands = (panel: CommandPanel) =>
  state.choices.filter((command) =>
    (choices[panel] as readonly Command['action'][]).includes(command.action),
  )
watch(
  () => route.query.panel,
  () => {
    if (!state.returning) state.dismiss()
  },
)

const panels = computed(() => {
  if (!profile.value) return {}
  const methods = state.snapshot?.methods
  const full = !sparse.value
  return {
    profile: { label: 'Edit profile' },
    ...(full && {
      passkeys: commands('passkeys').length ? { label: 'Passkeys' } : undefined,
      password: commands('password').length
        ? { label: 'Password', summary: methods?.password_set ? 'Password set' : undefined }
        : undefined,
      'second-factor': commands('second-factor').length
        ? { label: 'Second factor', summary: 'Code from an app' }
        : undefined,
      'linked-sign-ins':
        commands('linked-sign-ins').length || methods?.identities.items.length
          ? { label: 'Linked sign-ins' }
          : undefined,
      'api-keys': commands('api-keys').length ? { label: 'API keys' } : undefined,
      export: { label: settings.value.export, summary: 'Download demo data' },
      delete: state.snapshot?.deletion ? { label: settings.value.delete } : undefined,
    }),
  }
})
const exportReady = ref(false)
const navigation = [
  { id: 'overview', entries: [{ id: 'home', label: 'Overview', to: '/', icon: House }] },
  {
    id: 'examples',
    label: 'Library',
    entries: [
      { id: 'examples', label: 'App parts', to: '/app-parts', icon: Folder },
      { id: 'data', label: 'Data display', to: '/data', icon: Wallet },
    ],
  },
  {
    id: 'review',
    label: 'Review',
    entries: [{ id: 'charts', label: 'Charts', to: '/charts', icon: ChartColumn }],
  },
]
useHead({ title: 'Your account', htmlAttrs: { lang: locale } })
</script>

<template>
  <UiSidebarProvider>
    <a
      href="#account-main"
      class="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3"
      >{{ 'Skip to content' }}</a
    >
    <UiSidebar collapsible="offcanvas" role="complementary" :aria-label="'Sidebar'">
      <UiSidebarHeader class="px-4 py-3 font-semibold">{{ 'UI library' }}</UiSidebarHeader>
      <UiSidebarContent>
        <CustomSidebarNavigation :label="'Main navigation'" :groups="navigation" />
      </UiSidebarContent>
      <UiSidebarFooter>
        <CustomUserMenu
          v-if="profile"
          :account-id="profile.id"
          :name="profile.name"
          :picture-url="profile.pictureUrl"
          :account-navigation="{
            accountTo: accountPath,
            settingsTo: { path: settingsPath, query: { demo: 'account' } },
            label: 'Your account',
            ...(route.query.menu === 'descriptions' ? menuDescriptions : {}),
          }"
          :labels="menuLabels"
          @sign-out="state.signOut()"
        />
      </UiSidebarFooter>
    </UiSidebar>
    <UiSidebarInset id="account-main" tabindex="-1" class="min-w-0 px-4 py-4 md:px-8 md:py-8">
      <CustomSidebarTrigger class="mb-3 min-h-11 min-w-11 md:hidden" :label="'Toggle navigation'" />
      <UiButton v-if="example" @click="extras = !extras">{{ 'Toggle sections' }}</UiButton>
      <CustomAccountPage
        :labels="{
          title: 'Your account',
          description: 'Manage your profile, sign-in and data.',
          signIn: 'Sign-in',
          devices: locale === 'de-DE' ? 'Angemeldete Geräte' : 'Signed-in devices',
          appearance: 'Language and appearance',
          data: 'Access and data',
          close: 'Close panel',
          loading: 'Loading account',
          retry: 'Try again',
          empty: 'Sign in to manage your account.',
        }"
        :profile="profile"
        :panels="panels"
        :second-factor-enabled="
          route.query.factor === 'on' || state.snapshot?.methods?.totp_enabled
        "
        :loading="!profile && state.pending"
        :error="!profile && state.failed ? state.message : undefined"
        @retry="state.reload()"
      >
        <template #profile>
          <p v-if="state.message" role="status">{{ state.message }}</p>
          <CustomProfileEditor
            v-if="state.snapshot?.account && labels.editor"
            :account="state.snapshot.account"
            :state="state"
            :labels="labels.editor"
            :cancel="labels.cancel"
          />
          <UiButton v-if="mail" :disabled="state.pending" @click="state.sendConfirmationMail()">{{
            labels.sendMail
          }}</UiButton>
        </template>
        <template v-if="!example && state.logoutOthers && labels.sessions" #devices-action>
          <UiButton
            variant="ghost"
            class="h-auto min-h-11 max-w-full whitespace-normal text-muted-foreground"
            :aria-disabled="!state.canLogoutOthers"
            @click="state.logoutOthers?.()"
          >
            {{ logoutOthersLabels[locale === 'de-DE' ? 'de-DE' : 'en-US'] }}
          </UiButton>
        </template>
        <template v-if="extras && !sparse && state.sessions && labels.sessions && profile" #devices>
          <CustomAccountSessions
            :key="profile.id"
            compact
            :state="state"
            :labels="labels.sessions"
            :locale="locale"
          />
        </template>
        <template v-if="extras && !sparse && profile" #appearance>
          <Primitive
            v-if="wrappedSwitch || route.query.appearance === 'missing-divider'"
            :as-child="!wrappedSwitch"
            :class="wrappedSwitch ? 'divide-y' : undefined"
          >
            <CustomSettingsRow>
              <div v-if="wrappedSwitch" class="flex items-center gap-3">
                <span
                  class="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground max-sm:hidden"
                >
                  <Globe class="size-4" aria-hidden="true" />
                </span>
                <p class="text-sm font-medium">{{ settings.language }}</p>
              </div>
              <template v-else>{{ settings.language }}</template>
              <template #control>
                <Primitive :as-child="!wrappedSwitch" :class="wrappedSwitch ? select : undefined">
                  <CustomLanguageSwitch
                    v-model="locale"
                    show-name
                    :label="settings.language"
                    :locales="locales"
                  />
                </Primitive>
              </template>
            </CustomSettingsRow>
            <CustomSettingsRow>
              <div v-if="wrappedSwitch" class="flex items-center gap-3">
                <span
                  class="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground max-sm:hidden"
                >
                  <Moon class="size-4" aria-hidden="true" />
                </span>
                <p class="text-sm font-medium">{{ settings.theme }}</p>
              </div>
              <template v-else>{{ settings.theme }}</template>
              <template #control>
                <CustomThemeSwitch
                  inline
                  :label="settings.theme"
                  :light-label="settings.light"
                  :dark-label="settings.dark"
                  :system-label="settings.system"
                />
              </template>
            </CustomSettingsRow>
          </Primitive>
          <!-- Rows with tiles of the app's own, as some apps write them. -->
          <div v-else-if="route.query.appearance === 'tiles'" class="divide-y [&_button]:min-h-11">
            <div
              class="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div class="flex min-w-0 flex-1 basis-40 items-center gap-3">
                <span
                  class="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"
                >
                  <House class="size-4" aria-hidden="true" />
                </span>
                <div class="min-w-0">
                  <p class="text-sm font-medium">{{ settings.language }}</p>
                  <p class="text-sm text-muted-foreground">{{ 'Applies to emails too' }}</p>
                </div>
              </div>
              <CustomLanguageSwitch
                v-model="locale"
                class="ml-auto"
                show-name
                :label="settings.language"
                :locales="locales"
              />
            </div>
            <CustomSettingsRow class="flex-wrap py-2 [&>*]:max-w-full [&>*]:basis-auto">
              <div class="flex items-center gap-3 text-sm font-medium">
                <span
                  class="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"
                >
                  <House class="size-4" aria-hidden="true" />
                </span>
                {{ settings.theme }}
              </div>
              <template #control>
                <CustomThemeSwitch
                  show-name
                  :label="settings.theme"
                  :light-label="settings.light"
                  :dark-label="settings.dark"
                  :system-label="settings.system"
                />
              </template>
            </CustomSettingsRow>
          </div>
          <div v-else class="max-w-3xl divide-y">
            <div class="flex flex-wrap items-center justify-between gap-2 py-2">
              {{ settings.language }}
              <CustomLanguageSwitch
                v-model="locale"
                show-name
                :label="settings.language"
                :locales="locales"
              />
            </div>
            <CustomSettingsRow class="py-2">
              {{ settings.theme }}
              <template #control>
                <CustomThemeSwitch
                  inline
                  :label="settings.theme"
                  :light-label="settings.light"
                  :dark-label="settings.dark"
                  :system-label="settings.system"
                />
              </template>
            </CustomSettingsRow>
          </div>
        </template>
        <template v-for="panel in Object.keys(choices) as CommandPanel[]" :key="panel" #[panel]>
          <div class="space-y-4">
            <CustomAccountProviders
              v-if="panel === 'linked-sign-ins' && state.snapshot?.methods"
              :identities="state.snapshot.methods.identities.items"
              :unknown-provider="labels.unknownProvider"
              :manage="labels.manageProvider"
            />
            <p v-if="state.message" role="status">{{ state.message }}</p>
            <template v-if="state.result.secret || state.result.codes">
              <p>{{ state.result.secret ? labels.secret : labels.codes }}</p>
              <p class="wrap-anywhere whitespace-pre-wrap">
                {{ state.result.secret ?? state.result.codes?.join('\n') }}
              </p>
              <UiButton @click="state.dismiss()">{{ labels.dismiss }}</UiButton>
            </template>
            <CustomAccountForm
              v-else-if="state.selected"
              :key="state.selected.action"
              inline
              :state="state"
              :command="{ ...state.selected, detail: selectedDetail }"
              :labels="labels"
              @submit="state.submit"
            >
              <p v-if="state.selected.action === 'unlink_oidc'" class="wrap-anywhere">
                {{ selectedDetail }}
              </p>
            </CustomAccountForm>
            <CustomAccountActions
              v-else
              :commands="commands(panel)"
              :labels="labels"
              :pending="state.pending"
              @choose="state.choose"
              ><template #detail="{ command }">{{
                detail(command)
              }}</template></CustomAccountActions
            >
          </div>
        </template>
        <template #export>
          <CustomSettingsExport
            :labels="settings"
            :actions="[
              {
                id: 'csv',
                label: 'Export CSV',
                description: 'Download demo transactions as a spreadsheet.',
                success: exportReady ? 'Demo export ready.' : undefined,
              },
            ]"
            @export="exportReady = true"
          />
        </template>
        <template #delete>
          <CustomAccountDeletion
            :state="state"
            :labels="labels"
            :locale="locale"
            :consequences="'All entries in the demo account will be deleted.'"
          />
        </template>
      </CustomAccountPage>
      <details v-if="route.query.devices">
        <summary>Demo requests</summary>
        <p>Logout completions {{ state.logoutAllCount }}</p>
        <ul>
          <li v-for="(request, index) in requests" :key="index">{{ request }}</li>
        </ul>
      </details>
    </UiSidebarInset>
  </UiSidebarProvider>
</template>
