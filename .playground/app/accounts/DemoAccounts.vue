<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { preferredLocale } from '#ui/locale'
import {
  accountDeletionLabels,
  takeMailLink,
  takeProviderReturn,
  type ProfileAccount,
  type ProviderReturn,
  type MailLink,
} from '#ui/accounts'
import { fixture } from './fixture'

import { english, german, managementLabels } from './labels'
const locale = ref<string>(preferredLocale(['en-US', 'de-DE'], 'en-US'))
const locales = [
  { code: 'en-US', name: 'English' },
  { code: 'de-DE', name: 'Deutsch' },
  { code: 'de-AT', name: 'Deutsch (Österreich)' },
]
const examples = [
  'providerOnly',
  'passkeyOnly',
  'empty',
  'branded',
  'mobileLogin',
  'mobileNow',
  'mobileCode',
  'mobileOffline',
  'mobileError',
  'mobileProfileExpired',
  'mobilePreviewExpired',
  'mobileRepeatedCursor',
  'mobileChangingCursor',
  'mobileSlow',
  'mobileStale',
  'mobileStaleLate',
  'mobileStaleRetry',
  'mobileStaleError',
  'mailOnly',
  'mailMixed',
  'mailLogin',
  'mailFactor',
  'mailInvalid',
  'mailExpired',
  'mailReused',
  'mailSuperseded',
  'mailResume',
  'closed',
  'invitationOnly',
  'invite',
  'inviteOpen',
  'inviteProviderNew',
  'inviteClosed',
  'inviteSigned',
  'inviteMismatch',
  'inviteProof',
  'inviteInvalid',
  'inviteExpired',
  'inviteRevoked',
  'inviteExhausted',
  'inviteRetry',
  'manage',
  'manageScope',
  'manageScopeRevoke',
  'manageScopeRead',
  'manageDenied',
  'manageLoss',
  'manageRetry',
  'manageSlow',
]
const redirectDeletion = ['deletion', 'waiting'].includes(sessionStorage.getItem('demo-flow') ?? '')
const mode = ref('full')
const extended = computed(() => mode.value.startsWith('sessions'))
const logoutCompletions = ref(0)
const saved = shallowRef<ProfileAccount>()
const sessions = ref(0)
const updates = ref(0)
const revision = ref(0)
const labels = computed(() =>
  extended.value
    ? managementLabels(locale.value)
    : locale.value.startsWith('de')
      ? german
      : english,
)
function role(payload: unknown) {
  if (!payload || typeof payload !== 'object' || !('role' in payload)) return
  if (payload.role === 'admin') return 'Admin'
  if (payload.role === 'member') return locale.value.startsWith('de') ? 'Mitglied' : 'Member'
}
const scoped = computed(() => mode.value.startsWith('manageScope'))
const manager = computed(() =>
  mode.value.startsWith('manage') || ['mobileNow', 'mobileChangingCursor'].includes(mode.value)
    ? {
        inviter: 'Alex',
        scope: scoped.value ? 'team-7' : undefined,
        create: ['manageScopeRead', 'manageScopeRevoke'].includes(mode.value) ? false : undefined,
        revoke: mode.value === 'manageScopeRead' ? false : undefined,
        choices: [
          {
            purpose: locale.value.startsWith('de') ? 'Team beitreten' : 'Join team',
            payload: scoped.value ? { role: 'member' } : { team: 1 },
          },
          {
            purpose: locale.value.startsWith('de') ? 'Projekt lesen' : 'Read project',
            payload: scoped.value ? { role: 'admin' } : { project: 2 },
          },
        ],
      }
    : undefined,
)
const ready = ref(false)
const providerReturn = shallowRef<ProviderReturn>()
const requests = ref<string[]>([])
const config = computed(() => fixture(mode.value, requests.value))
const disabled = { apiKeys: false, deletion: false, confirmationMail: false, totpSetup: false }
const router = useRouter()
const mail = shallowRef<MailLink>()
onMounted(async () => {
  if (sessionStorage.getItem('demo-flow')) mode.value = 'redirect'
  providerReturn.value = await takeProviderReturn(router, config.value)
  const landing = router.currentRoute.value.query.mail
  if (landing === 'mailLogin' || landing === 'invitation') {
    const link = await takeMailLink(router, landing)
    mode.value = landing === 'invitation' ? 'invite' : 'mailLogin'
    mail.value = link ?? { action: landing, token: '' }
  }
  if (location.search === '?mail=reset' && location.hash) {
    const link = await takeMailLink(router, 'reset')
    if (link) {
      mode.value = 'reset'
      mail.value = link
    }
  }
  ready.value = true
})
watch(
  mode,
  (value) => {
    saved.value = undefined
    providerReturn.value = undefined
    if (value !== 'redirect') {
      sessionStorage.removeItem('demo-flow')
      sessionStorage.removeItem('demo-linked')
    }
    const action = value.startsWith('invite')
      ? 'invitation'
      : value.startsWith('mail') && !['mailOnly', 'mailMixed'].includes(value)
        ? 'mailLogin'
        : value === 'resetOther'
          ? 'reset'
          : value
    mail.value =
      action === 'confirmEmail' ||
      action === 'reset' ||
      action === 'invitation' ||
      action === 'mailLogin'
        ? { action, token: 'm'.repeat(43) }
        : undefined
  },
  { flush: 'sync' },
)
const panel = ref<HTMLElement>()
</script>
<template>
  <div ref="panel" class="grid gap-3">
    <UiLabel for="account-demo">Account demo</UiLabel>
    <UiNativeSelect id="account-demo" v-model="mode">
      <option
        v-for="option in [
          'full',
          'kinds',
          'deleteMail',
          'deleteFactor',
          'deleteNow',
          'deleteRefuse',
          'deleteChange',
          'deleteMissing',
          'deleteBlocked',
          'deleteOnlyPassword',
          'deleteOnlyPasskey',
          'deleteOnlyProvider',
          'deleteRecent',
          'deleteRecentUnlinked',
          'deleteRecentAppears',
          'deleteRecentPending',
          'deleteRecentChange',
          'deleteRecentOld',
          'deleteStale',
          'deleteStaleRetry',
          'deleteStaleEnded',
          'deleteStaleLegacy',
          'legacyMail',
          ...examples,
          'sessions',
          'sessionsEmpty',
          'sessionsRetry',
          'sessionsInitialRetry',
          'sessionsExpired',
          'profileRetry',
          'profileSlow',
          'legacy',
          'redirect',
          'restricted',
          'mixed',
          'slow',
          'fail',
          'expired',
          'missing',
          'fresh',
          'oldPassword',
          'oldPasskey',
          'oldFactor',
          'oldCode',
          'refreshFailure',
          'sessionLoss',
          'cancel',
          'unsupported',
          'reset',
          'resetOther',
          'confirmEmail',
        ]"
        :key="option"
        :value="option"
      >
        {{ option }}
      </option>
    </UiNativeSelect>
    <p>Use demo-password for deletion, 123456 for the authenticator or abcde-23456 for recovery.</p>
    <UiLabel for="account-language">English / Deutsch</UiLabel>
    <UiNativeSelect id="account-language" v-model="locale"
      ><option v-for="item in locales" :key="item.code" :value="item.code">
        {{ item.name }}
      </option></UiNativeSelect
    >
    <UiButton v-if="mode === 'mobileSlow'" @click="config.mobile?.signOut()"
      >Offline sign-out</UiButton
    >
    <CustomAccounts
      v-if="ready"
      :key="mode + revision"
      :sign-in="{
        divider: locale.startsWith('de') ? 'oder' : 'or',
        heading: locale.startsWith('de') ? 'Bei Beispiel anmelden' : 'Sign in to Example',
      }"
      :provider-return="providerReturn"
      :config="config"
      :deletion="{
        consequences: locale.startsWith('de')
          ? 'Alle Notizen werden gelöscht.'
          : 'All notes will be deleted.',
        blocked: mode === 'deleteBlocked' ? labels.problems.last_owner : undefined,
      }"
      :manager="manager"
      :destination="locale.startsWith('de') ? 'Beispiel' : 'Example'"
      :labels="
        examples.includes(mode)
          ? mode.startsWith('mobile')
            ? {
                ...labels,
                accountDeletion: accountDeletionLabels[locale.startsWith('de') ? 'de-DE' : 'en-US'],
              }
            : labels
          : {
              ...labels,
              provider: mode === 'legacy' ? 'Sign in with' : labels.provider,
              confirmation: ['legacy', 'deleteStaleLegacy'].includes(mode)
                ? undefined
                : labels.confirmation,
              accountDeletion:
                mode.startsWith('delete') || (mode === 'redirect' && redirectDeletion)
                  ? accountDeletionLabels[locale.startsWith('de') ? 'de-DE' : 'en-US']
                  : undefined,
              access: undefined,
              invitations: undefined,
              editor: mode === 'legacy' ? undefined : labels.editor,
            }
      "
      :actions="mode === 'restricted' ? disabled : undefined"
      :mail="mail"
      :locale="locale"
      :locales="locales"
      @account="
        ($event) => {
          saved = $event
          sessions++
        }
      "
      @profile="
        ($event) => {
          saved = $event
          updates++
        }
      "
      @logout-all="logoutCompletions++"
      @locale="locale = $event"
      @navigate="panel?.scrollIntoView()"
    >
      <template #deletion-export
        ><a href="data:text/plain,Demo" download="demo.txt">Export</a></template
      >
      <template #invitation="{ invitation }">
        <span>{{ role(invitation.payload) }}</span>
      </template>
    </CustomAccounts>
    <div v-if="saved" class="flex flex-wrap items-center gap-2">
      <CustomAvatar
        :account-id="saved.id"
        :identity="saved.displayName || saved.email"
        :picture-url="saved.pictureUrl"
      />
      <UiButton variant="outline" @click="revision++">{{
        locale.startsWith('de') ? 'Profil neu laden' : 'Reload profile'
      }}</UiButton>
    </div>
    <details>
      <summary>Demo requests</summary>
      <p>Sessions {{ sessions }} · Updates {{ updates }}</p>
      <p v-if="extended">Logout completions {{ logoutCompletions }}</p>
      <ol>
        <li v-for="(request, i) in requests" :key="i">{{ request }}</li>
      </ol>
    </details>
  </div>
</template>
