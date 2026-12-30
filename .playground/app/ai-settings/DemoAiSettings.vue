<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import {
  diagnostics,
  type AiModel,
  type AiRequest,
  type AiSave,
  type AiSettings,
  type AiStatus,
  type AiTarget,
  type AiTest,
} from '#ui/ai-settings'
import { english, german } from './labels'
import { settingsActive } from '#ui/settings/panel'
const locale = defineModel<string>({ default: 'en-US' })
const inSettings = inject(settingsActive, null)
const de = computed(() => locale.value === 'de-DE')
const labels = computed(() => (de.value ? german : english))
const scenarios = {
  active: ['Personal account', 'Persönliches Konto'],
  organization: [english.organization, german.organization],
  viewer: ['Viewer', 'Lesezugriff'],
  viewerWithoutConsent: ['Viewer without consent', 'Lesezugriff ohne Einwilligung'],
  forbidden: ['Own models banned', 'Eigene Modelle gesperrt'],
  ownOnly: ['Only your model', 'Nur eigenes Modell'],
  missing: ['No operator', 'Kein Betreiberangebot'],
  unavailable: ['Operator unavailable', 'Betreiberangebot gesperrt'],
  exhausted: ['Budget exhausted', 'Budget aufgebraucht'],
  zero: ['Zero budget', 'Kein Budget'],
  unlimited: ['Unlimited', 'Unbegrenzt'],
  hidden: ['No usage data', 'Ohne Verbrauchsdaten'],
  mismatch: ['Outdated disclosure', 'Veraltete Angaben'],
  local: ['Local exception', 'Lokale Ausnahme'],
  invalid: ['Missing key', 'Fehlender Schlüssel'],
  failure: ['Changes fail', 'Änderungen scheitern'],
}
const mode = ref<keyof typeof scenarios>('active')
const viewer = computed(() => mode.value === 'viewer' || mode.value === 'viewerWithoutConsent')
const outcome = ref<(typeof diagnostics)[number]>('success')
const presets: AiModel[] = [
  { protocol: 'openai', endpoint: 'https://north.example.com/v1', name: 'North 1' },
  { protocol: 'claude', endpoint: 'https://west.example.com/v1', name: 'West 2' },
]
const local = 'http://localhost:8000/v1'
const policy = computed(() => ({
  edit: !viewer.value,
  allowOwn: mode.value !== 'forbidden',
  approve: ({ endpoint }: AiModel) =>
    endpoint === local || /^https:\/\/(north|west|custom)\.example\.com\/v1$/.test(endpoint),
  localEndpoints: mode.value === 'local' ? [local] : [],
}))
const country = computed(() => (de.value ? 'Deutschland' : 'Germany'))
const settings = ref<AiSettings>({ subject: '', kind: 'person', displayName: '' })
const draft = ref<AiModel>()
const status = ref<AiStatus>()
const receipt = ref('')
const actions = ref(0)
let revision = 0
watch(
  mode,
  (value) => {
    const org = value === 'organization' || viewer.value
    const empty = ['organization', 'missing', 'unavailable', 'local'].includes(value)
    const own = empty
      ? undefined
      : {
          ...presets[0]!,
          provider: 'North',
          name: 'North 0',
          id: 'saved',
          country: country.value,
          eligible: true,
          hasKey: value !== 'invalid',
        }
    settings.value = {
      subject: String(++revision),
      displayName: org ? 'Studio' : 'Alex',
      kind: org ? 'organization' : 'person',
      own,
      operator:
        value === 'missing' || value === 'ownOnly'
          ? undefined
          : {
              ...presets[0]!,
              id: 'default',
              provider: 'River',
              endpoint: 'https://river.example.com/v1',
              country: country.value,
              name: 'River 3',
              eligible: value !== 'unavailable',
            },
      consent:
        own && value !== 'mismatch' && value !== 'viewerWithoutConsent' ? 'saved' : undefined,
    }
    status.value = undefined
    receipt.value = ''
  },
  { immediate: true },
)
const snapshot = computed(() => {
  const { own, operator } = settings.value
  return {
    ...settings.value,
    own: own && { ...own, country: country.value },
    operator: operator && { ...operator, country: country.value },
  }
})
const usage = computed(() =>
  mode.value === 'hidden'
    ? undefined
    : {
        today: mode.value === 'zero' ? 0 : 1250,
        limit:
          mode.value === 'unlimited'
            ? null
            : mode.value === 'zero'
              ? 0
              : mode.value === 'exhausted'
                ? 1250
                : 5000,
      },
)
const disclosure = computed(() => ({
  selection:
    mode.value === 'mismatch'
      ? 'old'
      : policy.value.allowOwn && settings.value.own?.hasKey
        ? settings.value.own.id
        : 'default',
  data: de.value
    ? 'Der Anbieter erhält deine Frage und den ausgewählten Text.'
    : 'The provider receives your question and the selected text.',
}))
const provider = (model: AiModel) => new URL(model.endpoint).hostname
const draftDisclosure = computed(
  () =>
    draft.value && {
      ...draft.value,
      provider: provider(draft.value),
      data: de.value
        ? 'Der Test sendet nur erfundene Fragen.'
        : 'The test sends only made-up questions.',
    },
)
const holdNext = ref(false)
const held = ref<AiStatus>()
function release() {
  status.value = held.value
  held.value = undefined
}
function run({ id, subject }: AiRequest, result: AiStatus['result'], apply?: () => void) {
  actions.value++
  status.value = { id, subject, result: 'pending' }
  if (!apply && holdNext.value) {
    held.value = { id, subject, result }
    holdNext.value = false
    return
  }
  setTimeout(() => {
    if (apply && settings.value.subject !== subject) return
    if (apply && mode.value === 'failure') result = 'failed'
    else apply?.()
    status.value = { id, subject, result }
  }, 400)
}
function describe({ entry }: AiSave) {
  const { protocol, endpoint, name } = entry
  receipt.value = [
    protocol,
    endpoint,
    name,
    entry.retain ? labels.value.stored : entry.key ? labels.value.key : labels.value.absent,
  ].join(' · ')
  return { protocol, endpoint, name }
}
function test(request: AiTest) {
  if ('entry' in request) describe(request)
  else receipt.value = request.selection
  run(request, outcome.value)
}
function save(request: AiSave) {
  const model = describe(request)
  const id = request.id
  run(request, 'updated', () => {
    settings.value.own = {
      ...model,
      id,
      eligible: true,
      provider: provider(model),
      country: country.value,
      hasKey: true,
    }
    settings.value.consent = undefined
  })
}
function enable({ selection, ...request }: AiTarget) {
  run(request, 'updated', () => {
    settings.value.consent = selection
  })
}
function disable(request: AiRequest) {
  run(request, 'updated', () => {
    settings.value.consent = undefined
  })
}
function remove(request: AiRequest) {
  run(request, 'updated', () => {
    settings.value.own = undefined
    settings.value.consent = undefined
  })
}
</script>
<template>
  <section aria-label="CustomAiSettings" class="space-y-5">
    <h2 v-if="!inSettings" class="text-xl font-semibold">CustomAiSettings</h2>
    <p v-if="!inSettings">
      {{
        de
          ? 'Offline-Demo. Verwende nur erfundene Schlüssel. Die Demo sendet keine Daten und kostet nichts.'
          : 'Offline demo. Enter made-up keys only. No data leaves the demo and tests are free.'
      }}
    </p>
    <div v-if="!inSettings" class="flex flex-wrap gap-3">
      <label
        >{{ de ? 'Sprache' : 'Language'
        }}<UiNativeSelect v-model="locale"
          ><option value="en-US">English</option>
          <option value="de-DE">Deutsch</option></UiNativeSelect
        ></label
      >
      <label
        >{{ de ? 'Beispiel' : 'Scenario'
        }}<UiNativeSelect v-model="mode"
          ><option v-for="(pair, value) in scenarios" :key="value" :value="value">
            {{ pair[de ? 1 : 0] }}
          </option></UiNativeSelect
        ></label
      >
      <label class="min-w-0 max-w-full"
        >{{ de ? 'Testergebnis' : 'Test result'
        }}<select
          v-model="outcome"
          class="block w-full max-w-sm rounded-md border bg-background p-2"
        >
          <option v-for="value in diagnostics" :key="value" :value="value">
            {{ labels[value] }}
          </option>
        </select></label
      >
      <label class="flex items-center gap-2">
        <UiCheckbox v-model="holdNext" :disabled="!!held" />
        {{ de ? 'Nächstes Testergebnis zurückhalten' : 'Hold next test result' }}
      </label>
      <UiButton v-if="held" type="button" @click="release">
        {{ de ? 'Testergebnis zustellen' : 'Deliver test result' }}
      </UiButton>
    </div>
    <p v-if="!inSettings">
      {{ de ? 'Weitere Basisadresse' : 'Custom base address' }} · https://custom.example.com/v1
    </p>
    <p v-if="mode === 'local'">{{ local }}</p>
    <CustomAiSettings
      :settings="snapshot"
      :locale="locale"
      :labels="labels"
      :policy="policy"
      :presets="presets"
      :usage="usage"
      :disclosure="disclosure"
      :draft-disclosure="draftDisclosure"
      :status="status"
      @draft="draft = $event"
      @test="test"
      @save="save"
      @remove="remove"
      @enable="enable"
      @disable="disable"
    />
    <p v-if="!inSettings" class="[overflow-wrap:anywhere]" :data-actions="actions">{{ receipt }}</p>
  </section>
</template>
