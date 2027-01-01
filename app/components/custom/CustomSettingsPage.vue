<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Link2 } from '@lucide/vue'
import {
  orderedGroups,
  resolveSettings,
  settingsLink,
  type SettingsGroup,
  type SettingsLabels,
} from '#ui/settings'
const props = defineProps<{
  labels: SettingsLabels
  groups: readonly SettingsGroup[]
  description?: string
  appOnly?: boolean
  loading?: boolean
  error?: string
  cardLabels?: Record<string, string>
}>()
defineEmits<{ retry: [] }>()
const route = useRoute()
function permalink(card: string) {
  const shared = ['account', 'appearance', 'notifications', 'export', 'delete'] as const
  const key = shared.find((id) => id === card)
  const name = props.cardLabels?.[card] ?? (key ? props.labels[key] : card)
  return props.labels.link.replace('{card}', () => name)
}
const frame = ref<HTMLElement>()
const accountCards = new Set([
  'account',
  'profile',
  'sessions',
  'language',
  'appearance',
  'export',
  'delete',
  'passkeys',
  'password',
  'second-factor',
  'linked-sign-ins',
  'api-keys',
])
const groups = computed(() =>
  orderedGroups(
    props.appOnly
      ? props.groups.map((group) => ({
          ...group,
          cards: group.cards.filter((card) => !accountCards.has(card)),
        }))
      : props.groups,
  ),
)
const selection = computed(() => resolveSettings(groups.value, route.hash, route.query.tab))
const active = computed(() => (props.loading || props.error ? undefined : selection.value.group))
const showNavigation = computed(() => !!active.value && groups.value.length > 1)
// Forget withdrawn groups so restoring access does not eagerly mount them.
const visited = reactive(new Set<string>())
watch(
  [groups, active],
  ([available, current]) => {
    for (const id of visited) if (!available.some((group) => group.id === id)) visited.delete(id)
    if (current) visited.add(current)
  },
  { immediate: true },
)
const panels = computed(() => groups.value.filter((group) => visited.has(group.id)))

// Reveal the linked card, also when it or the content above it arrives late.
// As soon as the user takes over, leave their focus and scroll position alone until they navigate.
onMounted(() => {
  watch(
    [active, groups],
    () => {
      // Scroll only the tab row. A label or permission change can happen far down the page.
      const row = frame.value?.querySelector('nav ul')
      const link = row?.querySelector('[aria-current]')
      if (!row || !link || row.scrollWidth <= row.clientWidth) return
      const tab = link.getBoundingClientRect()
      const strip = row.getBoundingClientRect()
      row.scrollLeft += tab.left - strip.left + (tab.width - strip.width) / 2
    },
    { immediate: true, flush: 'post' },
  )
  let session = new AbortController()
  watch(
    () => route.fullPath,
    (_, __, cleanup) => {
      const controller = new AbortController()
      session = controller
      const stop = () => controller.abort()
      cleanup(stop)
      for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
        window.addEventListener(event, stop, {
          capture: true,
          passive: true,
          signal: controller.signal,
        })
      }
    },
    { immediate: true },
  )
  watch(
    [() => route.fullPath, () => active.value && selection.value.card],
    async ([, id], _, cleanup) => {
      if (!id) return
      let current = true
      cleanup(() => {
        current = false
      })
      // v-show reveals a visited panel only after this watcher, and a hidden card takes no focus.
      await nextTick()
      if (!current || !frame.value || session.signal.aborted) return
      const target = document.getElementById(id)
      if (!target || !frame.value.contains(target)) return
      const reveal = () => target.scrollIntoView({ block: 'start', behavior: 'instant' })
      const observer = new ResizeObserver(reveal)
      const stop = () => observer.disconnect()
      cleanup(stop)
      session.signal.addEventListener('abort', stop, { once: true })
      target.focus({ preventScroll: true })
      reveal()
      observer.observe(frame.value)
      observer.observe(target.parentElement!)
      for (const sibling of target.parentElement!.children) observer.observe(sibling)
    },
    { immediate: true, flush: 'post' },
  )
})
</script>
<template>
  <div ref="frame" class="min-w-0">
    <CustomPageFrame kind="settings">
      <template #header>
        <h1 tabindex="-1" class="text-2xl font-semibold">{{ labels.title }}</h1>
        <p v-if="description" class="mt-1 text-sm text-muted-foreground">{{ description }}</p>
      </template>
      <template v-if="showNavigation" #aside>
        <nav data-layout-settings-tabs :aria-label="labels.navigation" class="border-b">
          <ul class="-mb-px flex gap-6.5 overflow-x-auto">
            <li v-for="group in groups" :key="group.id" class="shrink-0">
              <NuxtLink v-slot="{ href, navigate }" custom :to="settingsLink(route, group.id)">
                <a
                  :href="href ?? undefined"
                  :aria-current="active === group.id ? 'page' : undefined"
                  class="relative flex min-h-11 items-center px-0.5 text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=page]:text-foreground aria-[current=page]:after:pointer-events-none aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:border-b-2 aria-[current=page]:after:border-primary sm:min-h-9"
                  @click="navigate"
                  >{{ group.label }}</a
                >
              </NuxtLink>
            </li>
          </ul>
        </nav>
      </template>
      <div v-if="loading" role="status">
        <span class="sr-only">{{ labels.loading }}</span><UiSkeleton
          class="h-48 w-full motion-reduce:animate-none"
        />
      </div>
      <div v-else-if="error" class="space-y-3">
        <p role="alert">{{ error }}</p>
        <UiButton type="button" class="min-h-11" @click="$emit('retry')">{{
          labels.retry
        }}</UiButton>
      </div>
      <div v-else-if="!groups.length" class="space-y-3">
        <slot name="empty"
          ><p>{{ labels.empty }}</p>
          <UiButton type="button" class="min-h-11" @click="$emit('retry')">{{
            labels.retry
          }}</UiButton></slot
        >
      </div>
      <CustomSettingsPanel v-for="group in panels" :key="group.id" :active="group.id === active">
        <div
          v-for="card in group.cards"
          :id="card"
          :key="card"
          tabindex="-1"
          class="relative scroll-mt-24 rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
        >
          <slot :name="card" :active="group.id === active" />
          <NuxtLink v-slot="{ href, navigate }" custom :to="settingsLink(route, group.id, card)">
            <UiButton
              as-child
              variant="ghost"
              size="icon"
              class="absolute top-2 right-2 size-11 text-muted-foreground"
            >
              <a :aria-label="permalink(card)" :href="href ?? undefined" @click="navigate"
                ><Link2 aria-hidden="true"
              /></a>
            </UiButton>
          </NuxtLink>
        </div>
      </CustomSettingsPanel>
    </CustomPageFrame>
  </div>
</template>
