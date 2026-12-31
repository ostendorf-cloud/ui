<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { KeyRound, Sparkles } from '@lucide/vue'
import { settingsActive } from '#ui/settings/panel'
import {
  diagnostics,
  type AiDisclosure,
  type AiEntry,
  type AiLabels,
  type AiModel,
  type AiPolicy,
  type AiPresentation,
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
  presentation?: AiPresentation
}>()
const emit = defineEmits<{
  area: [area: NonNullable<AiPresentation['areas']>['entries'][number], enabled: boolean]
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
const consentOpen = ref(false)
const editorOpen = ref(false)
const consentTarget = ref<{ subject: string; selection: string }>()
const modelFocus = ref<HTMLElement>()
const panelActive = inject(settingsActive, null)
if (panelActive)
  watch(panelActive, (active) => {
    if (active) return
    confirming.value = false
    consentOpen.value = false
    editorOpen.value = false
  })
const operation = ref<{ id: string; kind: 'model' | 'draft' | 'selected' }>()
const result = ref<AiStatus['result']>()
const busy = computed(() => result.value === 'pending')
const editable = computed(() => props.policy.edit && props.policy.allowOwn)
const own = computed(() => props.settings.own)
const operator = computed(() =>
  props.settings.operator?.eligible ? props.settings.operator : undefined,
)
const operatorHost = computed(() => URL.parse(operator.value?.endpoint ?? '')?.host)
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
const ownSelected = computed(() => !!own.value && selected.value === own.value)
const receiver = computed(() => {
  if (!selected.value) return ''
  return (
    (selected.value === own.value
      ? props.presentation?.models?.own
      : props.presentation?.models?.operator
    )?.receiver ?? selected.value.provider
  )
})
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
    consentOpen.value = false
    if (confirmed || !props.policy.edit) editorOpen.value = false
    reset(own.value)
    if (confirmed) result.value = 'updated'
  },
  { immediate: true },
)
watch(
  () => props.settings.subject,
  () => {
    editorOpen.value = false
  },
)
watch(editorOpen, (open) => {
  if (!open && operation.value?.kind === 'draft') invalidate()
  if (
    open ||
    (!secret.value &&
      draft.endpoint === (own.value?.endpoint ?? '') &&
      draft.name === (own.value?.name ?? '') &&
      draft.protocol === (own.value?.protocol ?? 'openai'))
  )
    return
  const pending = busy.value ? operation.value : undefined
  reset(own.value)
  if (pending) {
    operation.value = pending
    result.value = 'pending'
  }
})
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
    if (status.result === 'updated' && operation.value.kind === 'model') {
      reset(own.value)
      editorOpen.value = false
    }
    result.value =
      status.result === 'updated' ||
      status.result === 'failed' ||
      diagnostics.includes(status.result)
        ? status.result
        : 'inconclusive'
  },
)
function start(kind: 'model' | 'draft' | 'selected' = 'selected') {
  const id = crypto.randomUUID()
  operation.value = { id, kind }
  result.value = 'pending'
  return { id, subject: props.settings.subject }
}
function submit(test: boolean) {
  if (!valid.value || busy.value || (test && exhausted.value)) return
  const entry: AiEntry = secret.value.trim()
    ? { ...draft, retain: false, key: secret.value }
    : { ...draft, retain: true }
  const request = { ...start(test ? 'draft' : 'model'), entry }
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
  else if (selected.value && data.value && receiver.value.trim() && !exhausted.value) {
    consentTarget.value = { subject: props.settings.subject, selection: selected.value.id }
    consentOpen.value = true
  }
}
function enable() {
  if (
    !consentOpen.value ||
    !props.policy.edit ||
    busy.value ||
    exhausted.value ||
    enabled.value ||
    !selected.value ||
    consentTarget.value?.selection !== selected.value.id ||
    consentTarget.value.subject !== props.settings.subject ||
    !data.value ||
    !receiver.value.trim()
  )
    return
  consentOpen.value = false
  emit('enable', { ...start(), selection: selected.value.id })
}
function closeEditor() {
  editorOpen.value = false
}
function restoreConsentFocus(event: Event) {
  event.preventDefault()
  const toggle = document.getElementById(uid + 'switch')
  if (toggle && !toggle.hasAttribute('disabled')) toggle.focus()
  else modelFocus.value?.focus()
}
function remove() {
  if (!confirming.value || !props.policy.edit || !own.value || busy.value) return
  confirming.value = false
  secret.value = ''
  emit('remove', start('model'))
}
</script>
<template>
  <section class="min-w-0 space-y-3 [overflow-wrap:anywhere]" :aria-labelledby="uid" :lang="locale">
    <div v-if="$slots.scope" :class="{ 'min-h-12 pr-14': panelActive }"><slot name="scope" /></div>
    <div class="min-w-0 space-y-6" data-layout-frame="models">
      <header
        ref="modelFocus"
        tabindex="-1"
        class="rounded-xl border bg-card p-5"
        :class="{ 'pt-12': panelActive && !$slots.scope }"
        data-slot="card"
      >
        <CustomSettingsRow>
          <div class="flex items-center gap-3">
            <CustomMark color-key="ai" tone="violet"><Sparkles class="size-5" /></CustomMark>
            <div class="min-w-0">
              <h2 :id="uid" class="font-semibold">{{ labels.title }}</h2>
              <p :id="uid + 'purpose'" class="text-sm text-muted-foreground">
                {{ presentation?.purpose ?? labels.editor }}
              </p>
              <div
                v-if="$slots['consent-status']"
                :id="uid + 'consent-status'"
                class="text-sm text-muted-foreground"
              >
                <slot name="consent-status" />
              </div>
              <p v-if="!policy.edit" class="text-sm text-muted-foreground">{{ labels.viewer }}</p>
            </div>
          </div>
          <template #control>
            <UiSwitch
              :id="uid + 'switch'"
              :aria-label="labels.current"
              :aria-describedby="
                $slots['consent-status'] ? uid + 'consent-status' : uid + 'purpose'
              "
              :aria-busy="busy"
              :model-value="enabled"
              :disabled="
                !policy.edit || busy || (!enabled && (!data || !receiver.trim() || exhausted))
              "
              @update:model-value="toggle"
            />
          </template>
        </CustomSettingsRow>
        <section
          v-if="presentation"
          :aria-labelledby="uid + 'sharing'"
          class="-mx-5 mt-4 space-y-2 border-t px-5 pt-4"
        >
          <h3 :id="uid + 'sharing'" class="sr-only">{{ presentation.sharing.heading }}</h3>
          <div class="grid grid-cols-3 gap-3">
            <div
              v-for="group in [
                presentation.sharing.sent,
                presentation.sharing.replaced,
                presentation.sharing.never,
              ]"
              :key="group.label"
              data-layout-frame="disclosure"
            >
              <h4
                class="text-sm font-semibold"
                :class="{
                  'text-success': group === presentation.sharing.sent,
                  'text-destructive': group === presentation.sharing.never,
                }"
              >
                {{ group.label }}
              </h4>
              <ul class="mt-1 space-y-1 text-sm text-muted-foreground">
                <li v-for="item in group.items" :key="item">{{ item }}</li>
              </ul>
            </div>
          </div>
          <details v-if="presentation.sharing.detailsLabel" class="text-sm">
            <summary class="cursor-pointer">{{ presentation.sharing.detailsLabel }}</summary>
            <div class="mt-2 space-y-2">
              <slot name="sharing-details" />
              <a
                :href="presentation.sharing.documentation.href"
                class="underline underline-offset-4"
              >
                {{ presentation.sharing.documentation.label }}
              </a>
            </div>
          </details>
          <a
            v-else
            :href="presentation.sharing.documentation.href"
            class="text-sm underline underline-offset-4"
            >{{ presentation.sharing.documentation.label }}</a
          >
        </section>
      </header>

      <p v-if="!operator" class="text-sm text-muted-foreground">
        {{ settings.operator ? labels.unavailable : labels.missing }}
      </p>
      <p v-if="!policy.allowOwn" class="text-sm text-muted-foreground">{{ labels.forbidden }}</p>
      <div
        v-if="operator || policy.allowOwn || (own && policy.edit)"
        class="space-y-4 rounded-xl border bg-card p-4 sm:p-5"
      >
        <h3 class="font-semibold">{{ presentation?.modelHeading ?? labels.current }}</h3>
        <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3">
          <div
            v-if="operator"
            class="min-w-0 space-y-3 rounded-lg border bg-card p-3 sm:p-4"
            :class="{ 'border-primary': selected === operator }"
          >
            <div class="flex items-center gap-2 sm:gap-3">
              <CustomMark
                color-key="operator"
                tone="green"
                class="max-sm:size-7!"
                :initials="labels.operator.slice(0, 1)"
              />
              <h4 class="text-sm font-semibold sm:text-base">{{ labels.operator }}</h4>
              <span
                aria-hidden="true"
                class="ml-auto size-4 shrink-0 rounded-full sm:size-5"
                :class="
                  selected === operator
                    ? 'border-[5px] border-primary'
                    : 'border-2 border-muted-foreground'
                "
              />
              <span v-if="selected === operator" class="sr-only">{{ labels.current }}</span>
            </div>
            <dl class="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2 gap-y-1 text-sm">
              <dt class="text-muted-foreground">{{ labels.name }}</dt>
              <dd>{{ presentation?.models?.operator?.name ?? operator.name }}</dd>
              <template v-if="operatorHost">
                <dt class="text-muted-foreground">{{ labels.endpoint }}</dt>
                <dd>{{ operatorHost }}</dd>
              </template>
              <template v-if="labels.location">
                <dt class="text-muted-foreground">{{ labels.location }}</dt>
                <dd>{{ presentation?.models?.operator?.location ?? operator.country }}</dd>
              </template>
              <template v-if="selected === operator && usage">
                <dt class="text-muted-foreground">{{ labels.used }}</dt>
                <dd>{{ format(usage.today) }}</dd>
                <dt class="text-muted-foreground">{{ labels.limit }}</dt>
                <dd>{{ usage.limit === null ? labels.unlimited : format(usage.limit) }}</dd>
              </template>
            </dl>
            <UiBadge
              v-if="!labels.location"
              variant="outline"
              class="max-w-full whitespace-normal text-muted-foreground"
              >{{ presentation?.models?.operator?.location ?? operator.country }}</UiBadge
            >
            <UiButton
              v-if="policy.edit && selected === operator"
              type="button"
              variant="link"
              class="h-auto min-h-9 max-w-full px-0 text-left text-xs whitespace-normal sm:text-sm"
              :disabled="busy || exhausted"
              :aria-description="labels.cost"
              @click="testSelected"
              >{{ labels.selected }}</UiButton
            >
          </div>
          <div
            v-if="policy.allowOwn || (own && policy.edit)"
            class="min-w-0 space-y-3 rounded-lg border bg-card p-3 sm:p-4"
            :class="{ 'border-primary': validOwn }"
          >
            <div class="flex items-center gap-2 sm:gap-3">
              <CustomMark color-key="own" tone="slate" class="max-sm:size-7!"
                ><KeyRound class="size-5"
              /></CustomMark>
              <h4 class="text-sm font-semibold sm:text-base">{{ labels.own }}</h4>
              <span
                aria-hidden="true"
                class="ml-auto size-4 shrink-0 rounded-full sm:size-5"
                :class="
                  validOwn ? 'border-[5px] border-primary' : 'border-2 border-muted-foreground'
                "
              />
              <span v-if="validOwn" class="sr-only">{{ labels.current }}</span>
            </div>
            <p class="text-sm text-muted-foreground">
              {{ own ? (presentation?.models?.own?.name ?? own.name) : labels.empty }}
            </p>
            <UiBadge
              v-if="own"
              variant="outline"
              class="max-w-full whitespace-normal text-muted-foreground"
              >{{ presentation?.models?.own?.location ?? own.country }}</UiBadge
            >
            <p v-if="editable && own && !validOwn" class="text-sm text-muted-foreground">
              {{ labels.invalid }}
            </p>

            <div
              v-if="ownSelected && (usage || policy.edit)"
              class="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground sm:gap-2 sm:text-sm"
            >
              <p v-if="usage">
                {{ labels.used }} · {{ format(usage.today) }}
                <span aria-hidden="true" class="sm:hidden">/</span>
                <span class="sr-only sm:not-sr-only">· {{ labels.limit }} ·</span>
                {{ usage.limit === null ? labels.unlimited : format(usage.limit) }}
              </p>
              <UiButton
                v-if="policy.edit"
                type="button"
                variant="link"
                class="h-auto min-h-9 max-w-full px-0 text-left text-xs whitespace-normal sm:text-sm"
                :disabled="busy || exhausted"
                :aria-description="labels.cost"
                @click="testSelected"
                >{{ labels.selected }}</UiButton
              >
            </div>
            <CustomDetailPanel
              v-if="editable || (own && policy.edit)"
              v-model:open="editorOpen"
              :title="editable ? labels.draft : labels.remove"
              :close-label="labels.close"
            >
              <template #trigger>
                <UiButton
                  variant="outline"
                  type="button"
                  class="h-auto min-h-9 max-w-full whitespace-normal"
                  :disabled="busy && editorOpen"
                  >{{
                    !editable
                      ? labels.remove
                      : own
                        ? (presentation?.edit ?? labels.draft)
                        : (presentation?.connect ?? labels.draft)
                  }}</UiButton
                >
              </template>
              <fieldset v-if="editable" :disabled="busy" class="min-w-0 space-y-4">
                <p v-if="own" class="text-sm">{{ own.hasKey ? labels.stored : labels.absent }}</p>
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
                    <UiInput
                      :id="uid + 'endpoint'"
                      v-model="draft.endpoint"
                      autocomplete="off"
                      type="url"
                    />
                    <p v-if="!allowed(draft)" class="text-sm">{{ labels.address }}</p>
                  </div>
                  <div class="space-y-2">
                    <UiLabel :for="uid + 'name'">{{ labels.name }}</UiLabel>
                    <UiInput :id="uid + 'name'" v-model="draft.name" autocomplete="off" />
                  </div>
                  <div class="space-y-2">
                    <UiLabel :for="uid + 'key'">{{ labels.key }}</UiLabel>
                    <UiInput
                      :id="uid + 'key'"
                      v-model="secret"
                      type="password"
                      autocomplete="new-password"
                    />
                    <p class="text-sm">{{ retain ? labels.retain : labels.required }}</p>
                  </div>
                </div>
                <p v-if="draftInfo?.data && draftInfo.data !== labels.cost">{{ draftInfo.data }}</p>
                <p class="text-sm text-muted-foreground">{{ labels.cost }}</p>
                <div class="flex flex-wrap gap-2">
                  <UiButton type="button" variant="outline" @click="closeEditor">{{
                    labels.cancel
                  }}</UiButton>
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
              <UiDialog v-if="own && policy.edit" v-model:open="confirming">
                <UiDialogTrigger as-child>
                  <UiButton type="button" variant="outline" :disabled="busy">{{
                    labels.remove
                  }}</UiButton>
                </UiDialogTrigger>
                <CustomDialogContent :close-label="labels.close" class="[overflow-wrap:anywhere]">
                  <UiDialogTitle class="pr-8">{{ labels.confirm }}</UiDialogTitle>
                  <UiDialogDescription
                    >{{ presentation?.models?.own?.name ?? own.name }} · {{ labels.fallback }} ·
                    {{
                      operator
                        ? (presentation?.models?.operator?.name ?? operator.name)
                        : labels.none
                    }}</UiDialogDescription
                  >
                  <CustomDialogFooter :close-label="labels.cancel">
                    <UiButton
                      type="button"
                      variant="destructive"
                      :disabled="busy"
                      @click="remove"
                      >{{ labels.remove }}</UiButton
                    >
                  </CustomDialogFooter>
                </CustomDialogContent>
              </UiDialog>
              <p v-if="editorOpen" role="status" class="text-sm text-muted-foreground">
                {{ result ? labels[result] : '' }}
              </p>
            </CustomDetailPanel>
          </div>
        </div>
      </div>

      <section
        v-if="presentation?.areas && presentation.areas.entries.length > 1"
        :aria-labelledby="uid + 'areas'"
        class="space-y-3"
      >
        <h3 :id="uid + 'areas'" class="font-semibold">{{ presentation.areas.heading }}</h3>
        <div data-slot="card" class="rounded-lg border bg-card px-4">
          <ul class="divide-y">
            <li v-for="(area, index) in presentation.areas.entries" :key="area.label" class="py-2">
              <CustomSettingsRow>
                <p class="font-semibold">{{ area.label }}</p>
                <p
                  v-if="area.pending"
                  :id="uid + 'pending' + index"
                  class="text-sm text-muted-foreground"
                >
                  {{ area.pending }}
                </p>
                <template #control>
                  <UiSwitch
                    :aria-label="area.label"
                    :aria-describedby="area.pending ? uid + 'pending' + index : undefined"
                    :model-value="area.enabled"
                    :disabled="!policy.edit || busy || !!area.pending"
                    @update:model-value="emit('area', area, $event)"
                  />
                </template>
              </CustomSettingsRow>
            </li>
          </ul>
        </div>
      </section>
      <div v-if="!selected && usage" class="text-sm text-muted-foreground">
        {{ labels.used }} · {{ format(usage.today) }} · {{ labels.limit }} ·
        {{ usage.limit === null ? labels.unlimited : format(usage.limit) }}
      </div>
      <slot name="automation" />
      <p v-if="selected && !data" class="text-sm text-muted-foreground">{{ labels.waiting }}</p>
      <p v-if="exhausted" class="text-sm text-muted-foreground">{{ labels.exhausted }}</p>
    </div>

    <div class="min-w-0">
      <p v-if="!editorOpen" role="status" class="text-sm text-muted-foreground">
        {{ result ? labels[result] : '' }}
      </p>
    </div>

    <UiDialog v-model:open="consentOpen">
      <CustomDialogContent :close-label="labels.close" @close-auto-focus="restoreConsentFocus">
        <UiDialogTitle class="pr-8">{{ labels.enable }}</UiDialogTitle>
        <UiDialogDescription
          >{{ receiver }} ·
          {{
            (selected === own ? presentation?.models?.own : presentation?.models?.operator)
              ?.location ?? selected?.country
          }}</UiDialogDescription
        >
        <p class="text-sm">{{ presentation?.consent ?? data }}</p>
        <CustomDialogFooter :close-label="labels.cancel">
          <UiButton type="button" @click="enable">{{ labels.enable }}</UiButton>
        </CustomDialogFooter>
      </CustomDialogContent>
    </UiDialog>
  </section>
</template>
