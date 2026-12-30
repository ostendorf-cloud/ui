<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
const props = defineProps<{
  title: string
  description?: string
  closeLabel: string
  address?: { key: string; value: string }
}>()
const localOpen = defineModel<boolean>('open', { default: false })
const router = useRouter()
const route = computed(() => router.currentRoute.value)
const open = computed(() =>
  props.address ? route.value.query[props.address.key] === props.address.value : localOpen.value,
)
const triggerId = useId()
let opener: HTMLElement | undefined
function restoreFocus(event: Event) {
  const trigger = document.querySelector<HTMLElement>(
    `[data-ui-detail-trigger="${CSS.escape(triggerId)}"]`,
  )
  const target = opener?.isConnected && !opener.matches(':disabled') ? opener : trigger
  opener = undefined
  if (!target || target.matches(':disabled')) return
  event.preventDefault()
  target.focus()
}
const historyKey = 'uiDetailPanelFrom'

async function setOpen(next: boolean) {
  if (
    next &&
    document.activeElement instanceof HTMLElement &&
    document.activeElement !== document.body
  )
    opener = document.activeElement
  if (!props.address) {
    localOpen.value = next
    return
  }
  if (next === open.value) return
  const { key, value } = props.address
  const query = { ...route.value.query, [key]: next ? value : undefined }
  const target = { path: route.value.path, query, hash: route.value.hash }
  const state = router.options.history.state
  if (next) await router.push({ ...target, state: { [historyKey]: route.value.fullPath } })
  else if (
    state[historyKey] === router.resolve(target).fullPath &&
    state.back === state[historyKey]
  )
    router.back()
  else await router.replace(target)
}
</script>

<template>
  <UiSheet :open="open" @update:open="setOpen">
    <UiSheetTrigger v-if="$slots.trigger" :data-ui-detail-trigger="triggerId" as-child
      ><slot name="trigger"
    /></UiSheetTrigger>
    <CustomSheetContent
      :close-label="closeLabel"
      :aria-describedby="description ? undefined : null"
      class="w-full overflow-y-auto bg-card text-card-foreground p-6 motion-reduce:animate-none! motion-reduce:transition-none md:w-[35rem] md:max-w-[35rem]"
      @close-auto-focus="restoreFocus"
    >
      <UiSheetHeader class="flex-row items-center gap-3 p-0 pr-10 text-left">
        <slot name="mark" />
        <div class="min-w-0 [overflow-wrap:anywhere]">
          <UiSheetTitle class="text-lg font-semibold">{{ title }}</UiSheetTitle>
          <UiSheetDescription v-if="description">{{ description }}</UiSheetDescription>
        </div></UiSheetHeader
      >
      <div class="min-w-0 space-y-4"><slot :close="() => setOpen(false)" /></div>
    </CustomSheetContent>
  </UiSheet>
</template>
