<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Monitor } from '@lucide/vue'
import type { AccountState, SessionLabels } from '#ui/accounts'
const props = defineProps<{
  state: AccountState
  labels: SessionLabels
  locale: string
  compact?: boolean
}>()
const id = useId()
const confirm = ref(false)
const heading = ref<HTMLElement>()
const pageButton = ref<{ $el: HTMLElement }>()
const confirmButton = ref<{ $el: HTMLElement }>()
const failed = ref(false)
const loggingOut = ref(false)
const busy = computed(
  () =>
    props.state.pending ||
    props.state.returning ||
    !!props.state.selected ||
    !!(props.state.result.secret || props.state.result.codes),
)
const formatter = computed(
  () => new Intl.DateTimeFormat(props.locale, { dateStyle: 'medium', timeStyle: 'short' }),
)
const times = ['created_at', 'last_used_at', 'expires_at'] as const
const labelsByTime = {
  created_at: 'created',
  last_used_at: 'lastUsed',
  expires_at: 'expires',
} as const
function format(value: string) {
  const time = Date.parse(value)
  return Number.isFinite(time) ? formatter.value.format(time) : ''
}
onMounted(() => {
  const sessions = props.state.sessions
  if (!sessions?.items && !sessions?.failed) void sessions?.load()
})
const canLoad = computed(() => props.state.sessions?.more || props.state.sessions?.failed)
watch(canLoad, (visible) => {
  if (!visible && pageButton.value?.$el === document.activeElement) heading.value?.focus()
})
function loadMore() {
  if (!busy.value) void props.state.sessions?.load()
}
function open(value: boolean) {
  if (loggingOut.value) return
  confirm.value = value
  failed.value = false
}
async function logout() {
  if (!confirm.value || loggingOut.value || busy.value) return
  failed.value = false
  loggingOut.value = true
  const success = await props.state.logoutAll()
  loggingOut.value = false
  if (success) confirm.value = false
  else {
    failed.value = true
    await nextTick()
    confirmButton.value?.$el.focus()
  }
}
</script>
<template>
  <section
    v-if="state.sessions"
    data-ui-account-part="signed-in devices"
    class="grid min-w-0 gap-2"
    :aria-labelledby="id"
  >
    <h3 :id="id" ref="heading" tabindex="-1" :class="compact ? 'sr-only' : 'font-medium'">
      {{ labels.heading }}
    </h3>
    <p v-if="state.logoutOthersFailed" role="alert">{{ labels.logoutError }}</p>
    <p v-if="state.sessions.pending" role="status">{{ labels.loading }}</p>
    <p v-else-if="state.sessions.failed" role="alert">{{ labels.loadError }}</p>
    <p v-else-if="state.sessions.items?.length === 0" role="status">{{ labels.empty }}</p>
    <ul v-if="state.sessions.items?.length" :class="compact ? 'divide-y' : 'grid gap-2'">
      <li
        v-for="(session, i) in state.sessions.items"
        :key="i"
        :class="compact ? 'flex gap-3 py-2.5' : 'rounded-md border p-3'"
      >
        <CustomMark v-if="compact" color-key="device" tone="violet" soft class="size-9!"
          ><Monitor class="size-4.5"
        /></CustomMark>
        <div class="min-w-0">
          <p
            v-if="session.current"
            :class="compact ? 'text-[0.9375rem]/5.5 font-semibold' : 'font-medium'"
          >
            {{ labels.current }}
          </p>
          <dl class="text-sm">
            <div v-for="key in times" :key="key" class="flex flex-wrap gap-x-2">
              <dt class="text-muted-foreground">{{ labels[labelsByTime[key]] }}</dt>
              <dd>
                <time :datetime="session[key]">{{ format(session[key]) }}</time>
              </dd>
            </div>
          </dl>
        </div>
      </li>
    </ul>
    <div class="flex flex-wrap gap-2">
      <UiButton
        v-if="canLoad"
        ref="pageButton"
        variant="outline"
        class="h-auto min-h-9 max-w-full py-1.75 wrap-anywhere whitespace-normal"
        :disabled="busy"
        :aria-disabled="state.sessions.pending"
        @click="loadMore"
        >{{ state.sessions.failed ? labels.retry : labels.more }}</UiButton
      >
      <UiAlertDialog :open="confirm" @update:open="open">
        <UiAlertDialogTrigger as-child>
          <UiButton
            variant="outline"
            class="h-auto min-h-9 max-w-full py-1.75 wrap-anywhere whitespace-normal"
            :disabled="busy"
            >{{ labels.logoutAll }}</UiButton
          >
        </UiAlertDialogTrigger>
        <UiAlertDialogContent>
          <UiAlertDialogHeader>
            <UiAlertDialogTitle>{{ labels.logoutAll }}</UiAlertDialogTitle>
            <UiAlertDialogDescription>{{ labels.consequences }}</UiAlertDialogDescription>
          </UiAlertDialogHeader>
          <p v-if="loggingOut" role="status">{{ labels.loggingOut }}</p>
          <p v-else-if="failed" role="alert">{{ labels.logoutError }}</p>
          <UiAlertDialogFooter>
            <UiAlertDialogCancel :disabled="loggingOut">{{ labels.cancel }}</UiAlertDialogCancel>
            <UiButton
              ref="confirmButton"
              variant="destructive"
              :disabled="busy || loggingOut"
              @click="logout"
              >{{ labels.confirm }}</UiButton
            >
          </UiAlertDialogFooter>
        </UiAlertDialogContent>
      </UiAlertDialog>
    </div>
  </section>
</template>
