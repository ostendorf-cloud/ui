<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { AccountConfig, AccountLabels, InvitationManager, Schema } from '#ui/accounts'
import { useManagement } from '#ui/accounts/management'
defineSlots<{
  invitation?(props: { invitation: Schema['InvitationMetadata'] }): unknown
}>()
const props = defineProps<{
  config: AccountConfig
  manager: InvitationManager
  labels: AccountLabels
  locale: string
}>()
const emit = defineEmits<{ lost: [] }>()
const l = computed(() => props.labels.invitations!)
const state = useManagement(props, () => emit('lost'))
const submitLabel = computed(() => (state.delivery === 'mail' ? l.value.mail : l.value.create))
const heading = ref<HTMLElement>()
const failure = ref<HTMLElement>()
const status = ref<HTMLElement>()
const link = ref<HTMLElement>()
async function change(action: 'list' | 'create' | 'revoke', invitationId?: string) {
  await state.run(action, invitationId)
  await nextTick()
  if (document.activeElement !== document.body) return
  const target =
    action === 'list' && state.admitted
      ? heading.value
      : (link.value?.querySelector('input') ?? status.value)
  ;(failure.value ?? target)?.focus()
}
const id = useId()
const date = computed(
  () => new Intl.DateTimeFormat(props.locale, { dateStyle: 'medium', timeStyle: 'short' }),
)
</script>
<template>
  <section class="grid min-w-0 gap-3" :aria-label="l.manage">
    <h3 ref="heading" tabindex="-1" class="font-medium">{{ l.manage }}</h3>
    <p ref="status" role="status" tabindex="-1">
      {{
        state.pending
          ? labels.pending
          : state.denied
            ? l.denied
            : state.invalid
              ? labels.invalidInput
              : state.notice
                ? l[state.notice]
                : ''
      }}
    </p>
    <p v-if="state.failed" ref="failure" tabindex="-1" role="alert">{{ labels.error }}</p>
    <UiButton
      v-if="state.failed || state.denied"
      :disabled="state.pending"
      @click="change('list')"
      >{{ labels.retry }}</UiButton
    >
    <template v-if="state.admitted">
      <form v-if="manager.create !== false" class="grid gap-2" @submit.prevent="change('create')">
        <UiLabel :for="id + 'delivery'">{{ l.delivery }}</UiLabel>
        <UiNativeSelect :id="id + 'delivery'" v-model="state.delivery" :disabled="state.pending">
          <option value="link">{{ l.link }}</option>
          <option value="mail">{{ l.mail }}</option>
        </UiNativeSelect>
        <template v-if="state.delivery === 'mail'">
          <UiLabel :for="id + 'email'">{{ labels.email }}</UiLabel>
          <UiInput
            :id="id + 'email'"
            v-model="state.email"
            type="email"
            required
            maxlength="254"
            :disabled="state.pending"
          />
        </template>
        <UiLabel :for="id + 'purpose'">{{ l.purpose }}</UiLabel>
        <UiNativeSelect :id="id + 'purpose'" v-model="state.choice" :disabled="state.pending">
          <option v-for="(option, index) in manager.choices" :key="index" :value="String(index)">
            {{ option.purpose }}
          </option>
        </UiNativeSelect>
        <UiLabel :for="id + 'expiry'">{{ l.expires }}</UiLabel>
        <UiInput
          :id="id + 'expiry'"
          v-model="state.expiry"
          type="datetime-local"
          required
          :disabled="state.pending"
        />
        <UiButton type="submit" :disabled="state.pending || !manager.choices.length">{{
          submitLabel
        }}</UiButton>
      </form>
      <div v-if="state.link" ref="link" class="grid gap-2">
        <UiInput readonly :aria-label="l.link" :model-value="state.link" />
        <UiButton :disabled="state.pending" @click="state.copy">{{ l.copy }}</UiButton>
      </div>
      <p v-if="!state.items.length && !state.pending && !state.failed">{{ l.empty }}</p>
      <ul class="grid gap-2">
        <li v-for="item in state.items" :key="item.id" class="grid gap-1 break-all">
          <span>{{ item.purpose }} · {{ item.email ?? item.id }}</span>
          <slot v-if="manager.scope !== undefined" name="invitation" :invitation="item" />
          <time :datetime="item.expires_at">{{ date.format(new Date(item.expires_at)) }}</time>
          <UiButton
            v-if="manager.revoke !== false"
            class="h-auto whitespace-normal break-all"
            variant="outline"
            :disabled="state.pending"
            @click="change('revoke', item.id)"
            >{{ l.revoke }} {{ item.purpose }} {{ item.email ?? item.id }}</UiButton
          >
        </li>
      </ul>
    </template>
  </section>
</template>
