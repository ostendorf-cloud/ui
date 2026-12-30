<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { settingsActive } from '#ui/settings/panel'
import {
  diagnostics,
  type AiDisclosure,
  type AiEntry,
  type AiLabels,
  type AiModel,
  type AiPolicy,
  type AiRequest,
  type AiSave,
  type AiSettings,
  type AiStatus,
  type AiTarget,
  type AiTest,
  type AiUsage,
} from '#ui/ai-settings'
const props = defineProps<{
  settings: AiSettings
  policy: AiPolicy
  labels: AiLabels
  locale: string
  presets: readonly AiModel[]
  disclosure?: AiDisclosure
  draftDisclosure?: AiModel & { provider: string; data: string }
  usage?: AiUsage
  status?: AiStatus
}>()
const emit = defineEmits<{
  draft: [value: AiModel | undefined]
  test: [request: AiTest]
  save: [request: AiSave]
  remove: [request: AiRequest]
  enable: [request: AiTarget]
  disable: [request: AiRequest]
}>()
const uid = useId()
const draft = reactive<AiModel>({ protocol: 'openai', endpoint: '', name: '' })
const secret = ref('')
const confirming = ref(false)
const panelActive = inject(settingsActive, null)
if (panelActive)
  watch(panelActive, (active) => {
    if (!active) confirming.value = false
  })
const operation = ref<{ id: string; changesModel: boolean }>()
const result = ref<AiStatus['result']>()
const busy = computed(() => result.value === 'pending')
const editable = computed(() => props.policy.edit && props.policy.allowOwn)
const own = computed(() => props.settings.own)
const operator = computed(() =>
  props.settings.operator?.eligible ? props.settings.operator : undefined,
)
const exhausted = computed(
  () => props.usage != null && props.usage.limit !== null && props.usage.today >= props.usage.limit,
)
const format = (value: number) => value.toLocaleString(props.locale)
function allowed(model: AiModel) {
  const { endpoint, protocol, name } = model
  if (
    !URL.canParse(endpoint) ||
    !/^https?:\/\/[^/]+(?:\/|$)/.test(endpoint) ||
    /^https?:\/\/[^/]*(@|:(?:\/|$))/.test(endpoint) ||
    /[\s?#\\]/.test(endpoint) ||
    /\/(chat\/completions|messages)\/?$/.test(endpoint)
  )
    return false
  const url = new URL(endpoint)
  if (url.username || url.password || !url.hostname) return false
  const host = url.hostname.replace(/\.$/, '')
  const local = props.policy.localEndpoints?.includes(endpoint)
  if (
    !local &&
    (url.protocol !== 'https:' ||
      !host.includes('.') ||
      /\.(local|internal|localhost)$|^\d+\.\d+\.\d+\.\d+$/.test(host))
  )
    return false
  return props.policy.approve({ endpoint, protocol, name })
}
const validOwn = computed(
  () =>
    props.policy.allowOwn &&
    own.value?.eligible &&
    own.value.hasKey &&
    own.value.name.trim() &&
    allowed(own.value),
)
const selected = computed(() => (validOwn.value ? own.value : operator.value))
const enabled = computed(() => !!selected.value && props.settings.consent === selected.value.id)
const data = computed(() =>
  selected.value &&
  props.disclosure?.selection === selected.value.id &&
  selected.value.provider.trim()
    ? props.disclosure.data.trim()
    : '',
)
const draftInfo = computed(() => {
  const d = props.draftDisclosure
  return d &&
    d.protocol === draft.protocol &&
    d.endpoint === draft.endpoint &&
    d.name === draft.name
    ? d
    : undefined
})
const retain = computed(
  () =>
    own.value?.hasKey &&
    own.value.protocol === draft.protocol &&
    own.value.endpoint === draft.endpoint,
)
const valid = computed(
  () =>
    editable.value && allowed(draft) && draft.name.trim() && (retain.value || secret.value.trim()),
)
function invalidate() {
  operation.value = undefined
  result.value = undefined
}
function reset(model?: AiModel) {
  draft.protocol = model?.protocol ?? 'openai'
  draft.endpoint = model?.endpoint ?? ''
  draft.name = model?.name ?? ''
  secret.value = ''
  confirming.value = false
  invalidate()
}
watch(
  [
    () => props.settings.subject,
    () => own.value?.id,
    () => selected.value?.id,
    editable,
    () => props.policy.edit,
  ],
  () => {
    const confirmed =
      props.status?.result === 'updated' &&
      props.status.subject === props.settings.subject &&
      props.status.id === operation.value?.id
    reset(own.value)
    if (confirmed) result.value = 'updated'
  },
  { immediate: true },
)
watch(
  [() => draft.protocol, () => draft.endpoint],
  () => {
    secret.value = ''
  },
  { flush: 'sync' },
)
watch(
  [draft, secret],
  () => {
    invalidate()
  },
  { flush: 'sync' },
)
watch(
  [draft, editable, () => props.settings.subject],
  () => emit('draft', editable.value && allowed(draft) ? { ...draft } : undefined),
  { deep: true, immediate: true },
)
watch(
  () => props.status,
  (status) => {
    if (
      !status ||
      status.id !== operation.value?.id ||
      status.subject !== props.settings.subject ||
      !busy.value ||
      status.result === 'pending'
    )
      return
    if (status.result === 'updated' && operation.value.changesModel) reset(own.value)
    result.value =
      status.result === 'updated' ||
      status.result === 'failed' ||
      diagnostics.includes(status.result)
        ? status.result
        : 'inconclusive'
  },
)
function start(changesModel = false) {
  const id = crypto.randomUUID()
  operation.value = { id, changesModel }
  result.value = 'pending'
  return { id, subject: props.settings.subject }
}
function submit(test: boolean) {
  if (!valid.value || busy.value || (test && exhausted.value)) return
  const entry: AiEntry = secret.value.trim()
    ? { ...draft, retain: false, key: secret.value }
    : { ...draft, retain: true }
  const request = { ...start(!test), entry }
  if (test) emit('test', request)
  else emit('save', request)
}
function testSelected() {
  if (props.policy.edit && selected.value && !busy.value && !exhausted.value)
    emit('test', { ...start(), selection: selected.value.id })
}
function toggle() {
  if (!props.policy.edit || busy.value) return
  if (enabled.value) emit('disable', start())
  else if (selected.value && data.value && !exhausted.value)
    emit('enable', { ...start(), selection: selected.value.id })
}
function remove() {
  if (!confirming.value || !props.policy.edit || !own.value || busy.value) return
  confirming.value = false
  secret.value = ''
  emit('remove', start(true))
}
</script>
<template>
  <section class="space-y-5 [overflow-wrap:anywhere]" :aria-labelledby="uid" :lang="locale">
    <header :class="{ 'pr-12': panelActive }">
      <h2 :id="uid" class="text-xl font-semibold">{{ labels.title }}</h2>
      <p>{{ labels[settings.kind] }} · {{ settings.displayName }}</p>
      <p v-if="policy.edit" class="text-sm text-muted-foreground">{{ labels.editor }}</p>
    </header>
    <div class="grid gap-4 md:grid-cols-2">
      <div class="space-y-2 rounded-lg border p-4">
        <h3 class="font-semibold">{{ labels.operator }}</h3>
        <p v-if="operator">
          {{ operator.provider }} · {{ operator.country }} · {{ operator.name }}
        </p>
        <p v-else>{{ settings.operator ? labels.unavailable : labels.missing }}</p>
      </div>
      <div class="min-w-0 space-y-2 rounded-lg border p-4">
        <h3 class="font-semibold">{{ labels.own }}</h3>
        <template v-if="own">
          <p>{{ own.provider }} · {{ own.country }} · {{ own.name }}</p>
          <p class="text-sm">{{ labels[own.protocol] }} · {{ own.endpoint }}</p>
          <p>{{ own.hasKey ? labels.stored : labels.absent }}</p>
          <p v-if="policy.allowOwn && !validOwn">{{ labels.invalid }}</p>
        </template>
        <p v-else>{{ labels.empty }}</p>
        <p v-if="!policy.allowOwn">{{ labels.forbidden }}</p>
        <UiDialog v-if="own && policy.edit" v-model:open="confirming">
          <UiDialogTrigger as-child>
            <UiButton type="button" variant="outline" :disabled="busy">{{
              labels.remove
            }}</UiButton>
          </UiDialogTrigger>
          <CustomDialogContent :close-label="labels.close" class="[overflow-wrap:anywhere]">
            <UiDialogTitle class="pr-8">{{ labels.confirm }}</UiDialogTitle>
            <UiDialogDescription>
              {{ own.name }} · {{ labels.fallback }} ·
              {{ operator ? operator.provider + ' · ' + operator.name : labels.none }}
            </UiDialogDescription>
            <CustomDialogFooter :close-label="labels.cancel">
              <UiButton type="button" variant="destructive" :disabled="busy" @click="remove">{{
                labels.remove
              }}</UiButton>
            </CustomDialogFooter>
          </CustomDialogContent>
        </UiDialog>
      </div>
    </div>
    <div class="space-y-2">
      <div class="flex max-w-3xl items-center justify-between gap-4">
        <div class="min-w-0">
          <h3 :id="uid + 'current'" class="font-semibold">{{ labels.current }}</h3>
          <div :id="uid + 'selection'" class="text-sm text-muted-foreground">
            <p>{{ selected ? selected.provider + ' · ' + selected.name : labels.none }}</p>
            <p v-if="selected">{{ data || labels.waiting }}</p>
            <p v-if="!policy.edit">{{ labels.viewer }}</p>
            <p v-else-if="busy">{{ labels.pending }}</p>
            <p v-else-if="!enabled && exhausted">{{ labels.exhausted }}</p>
          </div>
        </div>
        <UiSwitch
          :aria-labelledby="uid + 'current'"
          :aria-describedby="uid + 'selection'"
          :aria-busy="busy"
          :model-value="enabled"
          :disabled="!policy.edit || busy || (!enabled && (!data || exhausted))"
          @update:model-value="toggle"
        />
      </div>
      <p v-if="usage">
        {{ labels.used }} · {{ format(usage.today) }} · {{ labels.limit }} ·
        {{ usage.limit === null ? labels.unlimited : format(usage.limit) }}
      </p>
      <UiAlert v-if="exhausted && (!policy.edit || enabled)"
        ><UiAlertDescription>{{ labels.exhausted }}</UiAlertDescription></UiAlert
      >
      <template v-if="policy.edit && selected">
        <p class="text-sm text-muted-foreground">{{ labels.cost }}</p>
        <UiButton
          type="button"
          variant="outline"
          :disabled="busy || exhausted"
          @click="testSelected"
          >{{ labels.selected }}</UiButton
        >
      </template>
    </div>
    <fieldset v-if="editable" :disabled="busy" class="min-w-0 space-y-4 rounded-lg border p-4">
      <legend class="px-1 font-semibold">{{ labels.draft }}</legend>
      <div class="flex flex-wrap gap-2">
        <UiButton
          v-for="p in presets.filter(allowed)"
          :key="p.protocol + p.endpoint + p.name"
          type="button"
          variant="outline"
          class="h-auto max-w-full whitespace-normal [overflow-wrap:anywhere]"
          @click="reset(p)"
          >{{ labels.preset }} · {{ p.name }}</UiButton
        >
      </div>
      <div class="grid gap-4 md:grid-cols-2">
        <div class="space-y-2">
          <UiLabel :for="uid + 'protocol'">{{ labels.protocol }}</UiLabel>
          <UiNativeSelect :id="uid + 'protocol'" v-model="draft.protocol">
            <option value="openai">{{ labels.openai }}</option>
            <option value="claude">{{ labels.claude }}</option>
          </UiNativeSelect>
        </div>
        <div class="space-y-2">
          <UiLabel :for="uid + 'endpoint'">{{ labels.endpoint }}</UiLabel>
          <UiInput :id="uid + 'endpoint'" v-model="draft.endpoint" autocomplete="off" type="url" />
          <p v-if="!allowed(draft)" class="text-sm">{{ labels.address }}</p>
        </div>
        <div class="space-y-2">
          <UiLabel :for="uid + 'name'">{{ labels.name }}</UiLabel>
          <UiInput :id="uid + 'name'" v-model="draft.name" autocomplete="off" />
        </div>
        <div class="space-y-2">
          <UiLabel :for="uid + 'key'">{{ labels.key }}</UiLabel>
          <UiInput :id="uid + 'key'" v-model="secret" type="password" autocomplete="new-password" />
          <p class="text-sm">{{ retain ? labels.retain : labels.required }}</p>
        </div>
      </div>
      <p v-if="draftInfo">{{ draftInfo.provider }} · {{ draftInfo.data }}</p>
      <p class="text-sm text-muted-foreground">{{ labels.cost }}</p>
      <div class="flex flex-wrap gap-2">
        <UiButton type="button" variant="outline" @click="reset(own)">{{ labels.cancel }}</UiButton>
        <UiButton
          type="button"
          variant="secondary"
          :disabled="!valid || exhausted"
          @click="submit(true)"
          >{{ labels.test }}</UiButton
        >
        <UiButton type="button" :disabled="!valid" @click="submit(false)">{{
          labels.save
        }}</UiButton>
      </div>
    </fieldset>
    <p role="status" aria-live="polite">{{ result ? labels[result] : '' }}</p>
  </section>
</template>
