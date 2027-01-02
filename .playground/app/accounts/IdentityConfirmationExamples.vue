<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import {
  accountClient,
  accountHeader,
  useIdentityConfirmation,
  type IdentityConfirmationState,
  type ProviderResume,
} from '#ui/accounts'
import { problemText } from '#ui/accounts/actions'
import { fixture } from './fixture'
import { english, german } from './labels'
const props = defineProps<{ resume?: ProviderResume }>()
const language = ref(props.resume?.input.language ?? 'de-DE')
const labels = computed(() => (language.value === 'de-DE' ? german : english))
const variant = ref('draft')
const samples = [
  'draft',
  'without passkey',
  'password only',
  'password open',
  'code',
  'recovery',
  'after passkey',
  'busy',
  'error',
  'sign in again',
]
const sample = reactive<IdentityConfirmationState>({
  open: false,
  choices: [],
  view: 'choices',
  totp: false,
  pending: false,
  async confirm(method) {
    if (method === 'password') sample.view = 'password'
    else sample.dismiss()
  },
  dismiss() {
    sample.open = false
  },
})
function show() {
  const mode = variant.value
  const password = { id: 'password', label: '' }
  const passkey = { id: 'passkey', label: '' }
  const provider = { id: 'provider:demo', label: 'accounts.ostendorf.cloud' }
  sample.choices =
    mode === 'draft'
      ? [passkey, provider]
      : mode === 'password only'
        ? [password]
        : mode === 'without passkey'
          ? [provider, password]
          : [passkey, provider, password]
  sample.recovery = mode === 'recovery'
  sample.totp = ['code', 'recovery', 'after passkey'].includes(mode)
  sample.view =
    mode === 'sign in again'
      ? 'reauthenticate'
      : mode === 'after passkey'
        ? 'code'
        : sample.totp || mode === 'password open'
          ? 'password'
          : 'choices'
  sample.problem = mode === 'error' ? { code: 'unauthorized' } : undefined
  sample.pending = mode === 'busy'
  sample.open = true
  if (sample.pending)
    setTimeout(() => {
      sample.pending = false
    }, 2000)
}
const exampleLabels = computed(() =>
  variant.value === 'draft'
    ? {
        ...labels.value,
        confirmation: {
          ...labels.value.confirmation!,
          text:
            language.value === 'de-DE'
              ? 'Deine Anmeldung ist länger her. Danach wird das Token erstellt.'
              : 'You signed in a while ago. We’ll create the token after you confirm.',
        },
      }
    : labels.value,
)
const name = ref(props.resume?.input.name ?? '')
const scope = ref(props.resume?.input.scope ?? '')
const requests = ref<string[]>([])
const config = fixture('appAction', requests.value)
const api = accountClient(config)
const { state, run } = useIdentityConfirmation(config, {
  operation: 'create_api_key',
  resume: props.resume,
})
const result = ref('')
async function save() {
  const input = { name: name.value, scope: scope.value, language: language.value }
  try {
    const key = await run(
      async (proof) => {
        const { data } = await api.POST('/v1/accounts/current/api-keys', {
          params: { header: accountHeader(config) },
          body: { name: input.name, scope: input.scope, ...proof },
        })
        return data!.key
      },
      { input },
    )
    result.value = [
      key.name,
      key.scope,
      requests.value.filter((r) => r.endsWith('/api-keys')).length,
    ].join(' · ')
  } catch (error) {
    result.value = problemText(labels.value, error)
  }
}
onMounted(() => {
  if (props.resume) void save()
})
</script>
<template>
  <section class="grid max-w-md gap-3" aria-label="Identity confirmation">
    <template v-if="!resume">
      <UiNativeSelect v-model="language" aria-label="Example language"
        ><option>de-DE</option>
        <option>en-US</option></UiNativeSelect
      >
      <UiNativeSelect v-model="variant" aria-label="Confirmation example"
        ><option v-for="item in samples" :key="item">{{ item }}</option></UiNativeSelect
      >
      <UiButton @click="show">{{ labels.confirmation?.title }}</UiButton>
      <CustomIdentityConfirmation :state="sample" :labels="exampleLabels" />
      <form class="grid gap-2" @submit.prevent="save">
        <UiInput v-model="name" :aria-label="labels.name" required />
        <UiInput v-model="scope" :aria-label="labels.scope" required />
        <UiButton type="submit">{{ labels.create_api_key }}</UiButton>
      </form>
    </template>
    <output v-if="result">{{ result }}</output>
    <CustomIdentityConfirmation :state="state" :labels="labels" />
  </section>
</template>
