<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { commandText, fields } from '#ui/accounts/actions'
import type { AccountLabels, AccountState, Command } from '#ui/accounts'
import type { Values } from '#ui/accounts/operations'
const props = defineProps<{
  state: AccountState
  command: Command
  inline?: boolean
  labels: AccountLabels
}>()
const emit = defineEmits<{ submit: [values: Values, method: string] }>()
const id = useId()
const deletion = computed(() =>
  props.command.action === 'deletion' ? props.labels.accountDeletion : undefined,
)
const byMail = computed(() => props.state.snapshot?.deletion?.email_confirmation_required)
const description = computed(() => {
  if (
    props.state.combined &&
    props.labels.access &&
    ['provider', 'signup', 'mailRequest'].includes(props.command.action)
  )
    return props.labels.access.combined
  if (deletion.value) return byMail.value ? deletion.value.byMail : deletion.value.atOnce
  if (props.command.action === 'deletion') return props.labels.warning
  if (props.command.action === 'complete') return props.labels.secondFactor
  return props.command.detail ?? props.state.snapshot?.account?.email ?? props.labels.account
})
const form = ref<HTMLFormElement>()
onMounted(() => {
  if (
    (props.inline && props.command.action !== 'login') ||
    props.command.action === 'complete' ||
    props.command.action === 'confirmTotp'
  )
    form.value?.querySelector('input')?.focus()
})
const providers = computed(() =>
  props.state.verification.filter((item) => item.id.startsWith('provider:')),
)
const localMethods = computed(() =>
  props.state.verification.filter((item) => !item.id.startsWith('provider:')),
)
const method = ref(props.state.verification[0]?.id ?? 'recent')
watch(
  () => props.state.verification,
  (choices) => {
    if (!choices.some((v) => v.id === method.value)) method.value = choices[0]?.id ?? ''
  },
)
const values = ref<Values>({})
const pin = ref<string[]>([])
const recovery = ref(false)
const toProvider = computed(
  () => props.command.proof && !props.state.verified && method.value.startsWith('provider:'),
)
const factor = computed(
  () =>
    props.command.action === 'complete' ||
    (!toProvider.value &&
      props.command.proof &&
      (props.state.verified || method.value !== 'recent') &&
      props.state.snapshot?.methods?.totp_enabled),
)
watch([method, recovery], () => {
  delete values.value.currentPassword
  delete values.value.recovery
  pin.value = []
})
const inputs = computed(() => {
  if (toProvider.value) return []
  const list = fields(props.command.action).filter((key) => key !== 'otp')
  if (props.command.proof && !props.state.verified && method.value === 'password')
    list.push('currentPassword')
  if (factor.value && recovery.value) list.push('recovery')
  return list
})
let submitted = false
function focusField() {
  const password =
    props.command.action === 'login' && /^[^\s@]+@[^\s@]+$/.test(values.value.email ?? '')
  form.value
    ?.querySelector<HTMLInputElement>(password ? 'input[name=password]:enabled' : 'input:enabled')
    ?.focus()
}
watch(
  [() => props.state.pending, () => props.state.message, recovery],
  () => {
    if (props.inline && !props.state.pending && ((submitted && props.state.failed) || factor.value))
      focusField()
  },
  { flush: 'post' },
)
function verifyProvider(provider: string) {
  values.value = {}
  recovery.value = false
  pin.value = []
  emit('submit', {}, provider)
}
function submit() {
  if (toProvider.value) return
  submitted = true
  emit('submit', { ...values.value, otp: recovery.value ? '' : pin.value.join('') }, method.value)
  values.value = { email: values.value.email, name: values.value.name, scope: values.value.scope }
  pin.value = []
  nextTick(focusField)
}
</script>
<template>
  <form
    ref="form"
    :aria-label="inline ? commandText(labels, command) : undefined"
    class="grid min-w-0 gap-4"
    novalidate
    @submit.prevent="submit"
  >
    <template v-if="inline">
      <p v-if="command.action === 'complete' || (state.combined && command.action !== 'login')">
        {{ description }}
      </p>
    </template>
    <UiDialogHeader v-else>
      <UiDialogTitle>{{ commandText(labels, command) }}</UiDialogTitle>
      <UiDialogDescription class="break-all">{{ description }}</UiDialogDescription>
    </UiDialogHeader>
    <slot />
    <fieldset class="grid min-w-0 gap-4" :disabled="state.pending">
      <div v-if="state.result.setup" class="space-y-2">
        <p>{{ labels.setup }}</p>
        <code class="break-all">{{ state.result.setup }}</code>
      </div>
      <fieldset v-if="command.proof && !state.verified" class="grid gap-2">
        <legend class="mb-2 text-sm font-medium">{{ labels.verify }}</legend>
        <UiNativeSelect v-if="localMethods.length" v-model="method" :aria-label="labels.verify">
          <option v-for="item in localMethods" :key="item.id" :value="item.id">
            {{ item.label }}
          </option>
        </UiNativeSelect>
        <UiButton
          v-for="item in providers"
          :key="item.id"
          type="button"
          variant="outline"
          @click="verifyProvider(item.id)"
          >{{ item.label }}</UiButton
        >
      </fieldset>
      <div v-for="field in inputs" :key="field" class="grid gap-2">
        <div class="flex items-center justify-between">
          <UiLabel :for="id + field">{{ labels[field] }}</UiLabel>
          <slot v-if="field === 'password'" name="reset" />
        </div>
        <UiInput
          :id="id + field"
          v-model="values[field]"
          :name="field"
          :aria-invalid="(inline && state.failed) || undefined"
          :aria-describedby="inline && state.failed ? id + 'error' : undefined"
          :type="
            field === 'email'
              ? 'email'
              : field.toLowerCase().includes('password')
                ? 'password'
                : 'text'
          "
          :autocomplete="
            field === 'newPassword'
              ? 'new-password'
              : field === 'email'
                ? command.action === 'login'
                  ? 'username'
                  : 'email'
                : field === 'password' || field === 'currentPassword'
                  ? 'current-password'
                  : 'off'
          "
        />
      </div>
      <UiButton v-if="factor" type="button" variant="outline" @click="recovery = !recovery">{{
        recovery ? labels.otp : labels.recovery
      }}</UiButton>
      <fieldset v-if="(factor && !recovery) || command.action === 'confirmTotp'" class="space-y-2">
        <legend>{{ labels.otp }}</legend>
        <UiPinInput v-model="pin" :disabled="state.pending">
          <UiPinInputGroup>
            <UiPinInputSlot
              v-for="i in 6"
              :key="i"
              :index="i - 1"
              :aria-label="labels.otp"
              :aria-describedby="inline && state.failed ? id + 'error' : undefined"
              class="w-8"
            />
          </UiPinInputGroup>
        </UiPinInput>
      </fieldset>
    </fieldset>
    <p
      v-if="state.message || !inline"
      :id="id + 'error'"
      role="status"
      tabindex="-1"
      :class="{ 'text-destructive': inline && state.failed }"
    >
      {{ state.message }}
    </p>
    <template v-if="inline">
      <UiButton class="h-10 w-full" :disabled="state.pending" type="submit">{{
        commandText(labels, command)
      }}</UiButton>
      <UiButton
        v-if="command.action !== 'login'"
        type="button"
        variant="ghost"
        :disabled="state.pending"
        @click="state.dismiss"
        >{{ labels.cancel }}</UiButton
      >
    </template>
    <CustomDialogFooter v-else :close-label="labels.cancel">
      <UiButton
        v-if="!toProvider"
        :disabled="state.pending"
        type="submit"
        :variant="command.action === 'deletion' ? 'destructive' : 'default'"
        >{{ deletion && byMail ? deletion.request : commandText(labels, command) }}</UiButton
      >
    </CustomDialogFooter>
  </form>
</template>
