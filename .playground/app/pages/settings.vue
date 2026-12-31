<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { settingsLabels, type SettingsGroup } from '#ui/settings'
import DemoAccounts from '../accounts/DemoAccounts.vue'
import DemoAiSettings from '../ai-settings/DemoAiSettings.vue'
import { useAccounts, accountDeletionLabels } from '#ui/accounts'
import { profileName } from '#ui/accounts/actions'
import { english, german, managementLabels } from '../accounts/labels'
import { fixture } from '../accounts/fixture'
const route = useRoute()
const review = route.query.layout === 'review'
const balanceAmount = ref(100)
const balanceSaved = ref(false)
function saveBalanceAmount(value: string | number) {
  balanceAmount.value = Number(value)
  balanceSaved.value = true
}
const notifications = reactive({
  bank: true,
  repeat: false,
  higher: true,
  duplicate: true,
  cancellation: true,
  fixed: true,
  rate: false,
})
const notificationGroups = [
  {
    id: 'bank',
    en: 'Accounts and banks',
    de: 'Konten und Bank',
    entries: [
      {
        id: 'bank',
        en: 'Bank consent expires soon',
        de: 'Bank-Zustimmung endet bald',
        hint: ['14 days before', '14 Tage vorher'],
      },
      { id: 'repeat', en: 'Bank sync fails repeatedly', de: 'Bankabruf schlägt wiederholt fehl' },
    ],
  },
  {
    id: 'debits',
    en: 'Debits',
    de: 'Abbuchungen',
    entries: [
      { id: 'higher', en: 'Much higher than usual', de: 'Viel höher als sonst' },
      { id: 'duplicate', en: 'Possible duplicate', de: 'Vielleicht doppelt' },
    ],
  },
  {
    id: 'dates',
    en: 'Deadlines',
    de: 'Fristen',
    entries: [
      {
        id: 'cancellation',
        en: 'Cancellation deadline is close',
        de: 'Letzter Tag zum Kündigen ist nah',
      },
      { id: 'fixed', en: 'Fixed deposit matures soon', de: 'Festgeld läuft bald aus' },
      { id: 'rate', en: 'Promotional rate ends soon', de: 'Aktionszins läuft bald aus' },
    ],
  },
] as const
const notificationSaved = ref('')
function saveNotification(id: keyof typeof notifications, value: boolean) {
  notifications[id] = value
  notificationSaved.value = id
}
const extendedAccount = route.query.account === 'sessions'
const generalDeletion = ref(route.query.deletion === 'general')
const locale = ref(route.query.lang === 'de-DE' ? 'de-DE' : 'en-US')
const de = computed(() => locale.value === 'de-DE')
const labels = computed(() => settingsLabels[de.value ? 'de-DE' : 'en-US'])
useHead({ title: () => labels.value.title, htmlAttrs: { lang: 'en-US' } })
const locales = [
  { name: 'English', code: 'en-US' },
  { name: 'Deutsch', code: 'de-DE' },
]
const accountLabels = computed(() => ({
  ...(extendedAccount ? managementLabels(locale.value) : de.value ? german : english),
  accountDeletion: accountDeletionLabels[de.value ? 'de-DE' : 'en-US'],
}))
const config = fixture(extendedAccount ? 'sessions' : 'deleteMail', [])
const account = useAccounts(config, () => accountLabels.value)
const name = computed(() => {
  const profile = account.snapshot?.account
  return profile ? profileName(profile) : ''
})
const count = ref(Number(route.query.groups ?? 2))
const state = ref('ready')
const allowed = ref(true)
const delayed = ref(route.query.delay === 'yes')
const expanded = ref(false)
const identity = ref('both')
const fail = ref(false)
const permission = ref<NotificationPermission | 'unsupported'>('default')
const enabled = ref(false)
const balanceAlert = ref(true)
const confirm = ref(false)
function confirmDeletion() {
  confirm.value = false
  return run('delete')
}
watch(
  () => [route.fullPath, allowed.value, count.value, state.value],
  () => {
    confirm.value = false
  },
)
const feedback = reactive<Record<string, { pending?: boolean; success?: string; error?: string }>>(
  {},
)
async function run(id: string, next?: boolean) {
  if (feedback[id]?.pending) return
  feedback[id] = { pending: true }
  await new Promise((resolve) => setTimeout(resolve, 700))
  if (fail.value) {
    feedback[id] = { error: labels.value.failure }
    return
  }
  if (next !== undefined) enabled.value = next
  feedback[id] = {
    success:
      next !== undefined
        ? labels.value.success
        : id === 'delete'
          ? de.value
            ? 'Demokonto gelöscht.'
            : 'Demo account deleted.'
          : de.value
            ? 'Export bereit.'
            : 'Export ready.',
  }
}
const extras = computed(() =>
  [
    ['workspace', 'Workspace', 'Arbeitsbereich'],
    ['team', 'Team', 'Team'],
    ['billing', 'Billing', 'Abrechnung'],
    ['mail', 'Mail', 'E-Mail'],
    ['security', 'Security', 'Sicherheit'],
    ['integrations', 'Integrations', 'Integrationen'],
    ['audit', 'Activity', 'Aktivität'],
  ].map(([id, en, german]) => ({
    id: id!,
    label: (de.value ? german : en)!,
    slot: id + '-options',
    cards: [id + '-options'],
  })),
)
const groups = computed<SettingsGroup[]>(() => {
  if (state.value === 'empty') return []
  const l = labels.value
  if (review)
    return [
      {
        id: 'general',
        label: de.value ? 'Mitteilungen' : 'Notifications',
        cards: ['notifications', ...notificationGroups.map(({ id }) => id)],
      },
      { id: 'ai', label: l.ai, cards: ['models'] },
    ]
  return [
    {
      id: 'data',
      label: l.data,
      cards:
        count.value > 1 && allowed.value
          ? generalDeletion.value
            ? ['export']
            : ['delete', 'export']
          : [],
    },
    {
      id: 'general',
      label: l.general,
      cards: [
        ...(generalDeletion.value ? ['delete', 'notes'] : []),
        'notifications',
        ...(route.query.layout === 'demo' ? ['debits'] : []),
        'appearance',
        'account',
      ],
    },
    ...(count.value === 10 ? [{ id: 'ai', label: l.ai, cards: ['models'] }, ...extras.value] : []),
  ]
})
const actions = computed(() => [
  {
    id: 'csv',
    label: 'Export CSV',
    description: de.value ? 'Alle Buchungen als Tabelle.' : 'All transactions in a spreadsheet.',
    ...feedback.csv,
  },
  {
    id: 'zip',
    label: 'Export ZIP',
    description: de.value ? 'Alle Belege als Archiv.' : 'All receipts in one archive.',
    ...feedback.zip,
  },
])
const consequences = computed(() =>
  de.value
    ? 'Alle Einträge im Demokonto gehen verloren.'
    : 'You will lose all entries in the demo account.',
)
const visible = computed(() =>
  groups.value.map((group) => ({
    ...group,
    cards: group.cards.filter((id) => !delayed.value || id !== 'delete'),
  })),
)
const names = computed(() => ({
  ...labels.value,
  models: labels.value.ai,
  ...Object.fromEntries(extras.value.map((group) => [group.slot, group.label])),
}))
</script>
<template>
  <CustomSettingsPage
    v-if="route.query.demo === 'account'"
    app-only
    :labels="labels"
    :groups="[{ id: 'general', label: labels.general, cards: ['account', 'notifications'] }]"
  >
    <template #account
      ><CustomSettingsAccount :labels="labels" :display-name="'Hidden example'"
    /></template>
    <template #notifications
      ><CustomSettingsNotifications
        :labels="labels"
        :model-value="enabled"
        :available="true"
        permission="default"
        @update:model-value="run('browser', $event)"
    /></template>
  </CustomSettingsPage>
  <div v-else :lang="locale">
    <CustomSettingsPage
      :labels="labels"
      :groups="visible"
      :description="
        review ? (de ? 'Änderungen gelten sofort' : 'Changes apply immediately') : undefined
      "
      :card-labels="names"
      :loading="state === 'loading'"
      :error="
        state === 'error' ? (de ? 'Laden fehlgeschlagen.' : 'Could not load settings.') : undefined
      "
      @retry="state = 'ready'"
    >
      <template #notes><CustomSettingsCard :title="de ? 'Notizen' : 'Notes'" /></template>
      <template #account>
        <CustomAccounts
          v-if="generalDeletion"
          :state="account"
          :config="config"
          :labels="accountLabels"
          :locale="locale"
          :locales="locales"
        />
        <CustomSettingsAccount
          v-else
          :labels="labels"
          :management="
            extendedAccount ? { state: account, labels: accountLabels, locale } : undefined
          "
          :display-name="extendedAccount ? name : identity === 'none' ? '' : 'Robin Example'"
          :email="
            extendedAccount
              ? account.snapshot?.account?.email
              : identity === 'both'
                ? 'robin@example.com'
                : undefined
          "
          :description="
            identity === 'both'
              ? undefined
              : de
                ? 'Die Angaben kommen vom Anmeldedienst.'
                : 'These details come from the sign-in provider.'
          "
        >
          <div v-if="expanded" class="h-screen">{{ labels.account }}</div>
        </CustomSettingsAccount>
      </template>
      <template #appearance
        ><CustomSettingsAppearance v-model:locale="locale" :labels="labels" :locales="locales"
      /></template>
      <template #notifications
        ><CustomSettingsNotifications
          :model-value="enabled"
          :labels="labels"
          :available="permission !== 'unsupported'"
          :permission="permission === 'unsupported' ? 'default' : permission"
          v-bind="feedback.browser"
          @update:model-value="run('browser', $event)"
        />
      </template>
      <template
        v-for="group in extras.filter(({ id }) => id !== 'security')"
        :key="group.id"
        #[group.slot]
      >
        <CustomSettingsCard :title="group.label">
          <label class="grid max-w-2xl gap-2">{{ de ? 'Notiz' : 'Note' }}<UiInput /></label>
        </CustomSettingsCard>
      </template>
      <template v-for="group in notificationGroups" :key="group.id" #[group.id]>
        <CustomSettingsCard :title="de ? group.de : group.en">
          <div class="divide-y">
            <CustomSettingsRow v-for="entry in group.entries" :key="entry.id" class="py-2">
              <label :for="'demo-notification-' + entry.id" class="text-sm font-medium">{{
                de ? entry.de : entry.en
              }}</label>
              <p v-if="'hint' in entry" class="text-sm text-muted-foreground">
                {{ entry.hint[de ? 1 : 0] }}
              </p>
              <template #control>
                <UiSwitch
                  :id="'demo-notification-' + entry.id"
                  :model-value="notifications[entry.id]"
                  @update:model-value="saveNotification(entry.id, $event)"
                />
              </template>
            </CustomSettingsRow>
            <CustomSettingsRow v-if="group.id === 'debits'" class="py-2">
              <label for="balance-alert" class="text-sm font-medium">{{
                de ? 'Für den Monat bleibt wenig Geld' : 'Low balance'
              }}</label>
              <p id="balance-hint" class="text-sm text-muted-foreground">
                {{
                  de
                    ? 'Melde, wenn der Kontostand unter den Betrag fällt.'
                    : 'Notify me below this amount.'
                }}
              </p>
              <template #control>
                <UiInput
                  type="number"
                  min="0"
                  :model-value="balanceAmount"
                  :aria-label="de ? 'Betrag' : 'Amount'"
                  class="w-24"
                  @update:model-value="saveBalanceAmount"
                />
                <UiSwitch
                  id="balance-alert"
                  v-model="balanceAlert"
                  aria-describedby="balance-hint"
                  @update:model-value="balanceSaved = true"
                />
              </template>
            </CustomSettingsRow>
          </div>
          <p
            v-if="group.id === 'debits' && balanceSaved"
            role="status"
            class="text-sm text-muted-foreground"
          >
            {{ labels.success }}
          </p>
          <p
            v-if="group.entries.some(({ id }) => id === notificationSaved)"
            role="status"
            class="text-sm text-muted-foreground"
          >
            {{ labels.success }}
          </p>
        </CustomSettingsCard>
      </template>
      <template #security-options><DemoAccounts /></template>
      <template #models>
        <DemoAiSettings v-model="locale" />
      </template>
      <template #export
        ><CustomSettingsExport :labels="labels" :actions="actions" @export="run"
      /></template>
      <template #delete="{ active }">
        <CustomAccountDeletion
          v-if="generalDeletion"
          :state="account"
          :labels="accountLabels"
          :locale="locale"
          :consequences="consequences"
          ><template #export
            ><UiButton type="button" @click="run('export')">{{ labels.export }}</UiButton></template
          ></CustomAccountDeletion
        >
        <UiDialog v-else :open="active && confirm" @update:open="confirm = $event">
          <CustomSettingsDelete
            :labels="labels"
            :consequences="consequences"
            v-bind="feedback.delete"
          >
            <label class="grid max-w-2xl gap-2"
              >{{ de ? 'Grund (optional)' : 'Reason (optional)' }}<UiInput
            /></label>
            <UiDialogTrigger as-child
              ><UiButton
                variant="destructive"
                class="min-h-11"
                :disabled="feedback.delete?.pending"
                >{{ labels.review }}</UiButton
              ></UiDialogTrigger
            >
          </CustomSettingsDelete>
          <CustomDialogContent :close-label="de ? 'Schließen' : 'Close'">
            <UiDialogTitle>{{ labels.delete }}</UiDialogTitle>
            <UiDialogDescription>{{ consequences }}</UiDialogDescription>
            <CustomDialogFooter :close-label="de ? 'Abbrechen' : 'Cancel'">
              <UiButton variant="destructive" @click="confirmDeletion">{{
                labels.delete
              }}</UiButton>
            </CustomDialogFooter>
          </CustomDialogContent>
        </UiDialog>
      </template>
    </CustomSettingsPage>
    <details v-if="!review" lang="en-US" class="mx-auto mt-12 max-w-3xl border-t py-4 text-sm">
      <summary class="cursor-pointer">Demo controls</summary>
      <div class="mt-4 flex flex-wrap gap-4">
        <label
          >Groups
          <select v-model.number="count">
            <option>1</option>
            <option>2</option>
            <option>10</option>
          </select></label
        >
        <label
          >Page state
          <select v-model="state">
            <option v-for="item in ['ready', 'loading', 'empty', 'error']" :key="item">
              {{ item }}
            </option>
          </select></label
        >
        <label
          >Permission
          <select v-model="permission">
            <option v-for="item in ['default', 'denied', 'unsupported', 'granted']" :key="item">
              {{ item }}
            </option>
          </select></label
        >
        <label
          >Account details
          <select v-model="identity">
            <option v-for="item in ['both', 'name', 'none']" :key="item">{{ item }}</option>
          </select></label
        >
        <label><input v-model="generalDeletion" type="checkbox" /> Delete in General</label>
        <label><input v-model="allowed" type="checkbox" /> Allow data</label>
        <label><input v-model="delayed" type="checkbox" /> Delay deletion card</label>
        <label><input v-model="expanded" type="checkbox" /> Expand account</label>
        <label><input v-model="fail" type="checkbox" /> Fail requests</label>
      </div>
    </details>
  </div>
</template>
