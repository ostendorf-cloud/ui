<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ChartColumn, Folder, House, Wallet } from '@lucide/vue'
import { accountPath, settingsPath, type AccountPanel } from '#ui/account-page'
import { accountDeletionLabels, useAccounts, type Command } from '#ui/accounts'
import { profileName } from '#ui/accounts/actions'
import { settingsLabels } from '#ui/settings'
import { fixture } from '../accounts/fixture'
import { managementLabels } from '../accounts/labels'
import { menuLabels } from '../menu'

definePageMeta({
  alias: ['/profile'],
  middleware: (to) => {
    if (to.path === '/profile')
      return navigateTo({ path: '/account', query: to.query, hash: to.hash }, { replace: true })
  },
})
const route = useRoute()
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
const state = useAccounts(fixture('sessionsAccount', []), () => labels.value)
const profile = computed(() => {
  const account = state.snapshot?.account
  return account && { id: account.id, name: profileName(account), email: account.email }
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
        ? { label: 'Second factor', summary: methods?.totp_enabled ? 'Enabled' : 'Disabled' }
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
          :account-navigation="{
            accountTo: accountPath,
            settingsTo: { path: settingsPath, query: { demo: 'account' } },
            label: 'Your account',
          }"
          :labels="menuLabels"
          @sign-out="state.signOut()"
        />
      </UiSidebarFooter>
    </UiSidebar>
    <UiSidebarInset id="account-main" tabindex="-1" class="min-w-0 px-4 py-4 md:px-8 md:py-8">
      <CustomSidebarTrigger class="mb-3 min-h-11 min-w-11 md:hidden" :label="'Toggle navigation'" />
      <CustomAccountPage
        :labels="{
          title: 'Your account',
          description: 'Manage your profile, sign-in and data.',
          signIn: 'Sign-in',
          devices: 'Signed-in devices',
          appearance: 'Language and appearance',
          data: 'Access and data',
          close: 'Close panel',
          loading: 'Loading account',
          retry: 'Try again',
          empty: 'Sign in to manage your account.',
        }"
        :profile="profile"
        :panels="panels"
        :loading="!profile && state.pending"
        :error="!profile && state.failed ? state.message : undefined"
        @retry="state.reload()"
      >
        <template #profile>
          <CustomProfileEditor
            v-if="state.snapshot?.account && labels.editor"
            :account="state.snapshot.account"
            :state="state"
            :labels="labels.editor"
            :cancel="labels.cancel"
          />
        </template>
        <template v-if="!sparse && state.sessions && labels.sessions && profile" #devices>
          <CustomAccountSessions
            :key="profile.id"
            compact
            :state="state"
            :labels="labels.sessions"
            :locale="locale"
          />
        </template>
        <template v-if="!sparse && profile" #appearance>
          <div class="max-w-3xl divide-y">
            <div class="flex flex-wrap items-center justify-between gap-2 py-2">
              {{ settings.language }}
              <CustomLanguageSwitch
                v-model="locale"
                show-name
                :label="settings.language"
                :locales="locales"
              />
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 py-2">
              {{ settings.theme }}
              <CustomThemeSwitch
                show-name
                :label="settings.theme"
                :light-label="settings.light"
                :dark-label="settings.dark"
                :system-label="settings.system"
              />
            </div>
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
              :command="state.selected"
              :labels="labels"
              @submit="state.submit"
            />
            <CustomAccountActions
              v-else
              :commands="commands(panel)"
              :labels="labels"
              :pending="state.pending"
              @choose="state.choose"
            />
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
    </UiSidebarInset>
  </UiSidebarProvider>
</template>
