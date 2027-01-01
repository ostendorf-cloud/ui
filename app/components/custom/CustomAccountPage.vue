<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { ChevronRight, CircleCheck, Download, Fingerprint, KeyRound, Mail, X } from '@lucide/vue'
import type { AccountPanel, AccountPanelLabel } from '#ui/account-page'

const props = withDefaults(
  defineProps<{
    labels: {
      title: string
      description?: string
      signIn: string
      devices: string
      appearance: string
      data: string
      close: string
      loading: string
      empty: string
      retry: string
    }
    profile?: { id: string; name: string; email?: string; pictureUrl?: string; detail?: string }
    panels?: Partial<Record<AccountPanel, AccountPanelLabel>>
    secondFactorEnabled?: boolean
    loading?: boolean
    error?: string
  }>(),
  { profile: undefined, panels: undefined, secondFactorEnabled: undefined, error: undefined },
)
defineEmits<{ retry: [] }>()
const slots = defineSlots<
  {
    [P in AccountPanel]?: (props: { close: () => void }) => unknown
  } & {
    devices?(): unknown
    'devices-action'?(): unknown
    appearance?(): unknown
    empty?(): unknown
  }
>()

const sections = [
  {
    id: 'signIn',
    items: [
      { id: 'passkeys', icon: Fingerprint, tone: 'green' },
      { id: 'password', icon: KeyRound, tone: 'blue' },
      { id: 'second-factor', icon: CircleCheck, tone: 'teal' },
      { id: 'linked-sign-ins', icon: Mail, tone: 'pink' },
    ],
  },
  { id: 'devices', items: [] },
  { id: 'appearance', items: [] },
  {
    id: 'data',
    items: [
      { id: 'api-keys', icon: KeyRound, tone: 'blue' },
      { id: 'export', icon: Download, tone: 'teal' },
      { id: 'delete', icon: X, tone: 'red' },
    ],
  },
] as const
const visibleSections = () =>
  sections
    .map(({ id, items }) => ({
      id,
      items: items.flatMap((item) => {
        const text = props.panels?.[item.id]
        return text && slots[item.id] ? [{ ...item, ...text }] : []
      }),
    }))
    .filter(
      ({ id, items }) => items.length || ((id === 'devices' || id === 'appearance') && slots[id]),
    )
</script>

<template>
  <div data-ui-account-page>
    <CustomPageFrame kind="settings">
      <template #header>
        <h1 tabindex="-1" class="text-xl font-semibold">{{ labels.title }}</h1>
        <p v-if="labels.description" class="text-sm text-muted-foreground">
          {{ labels.description }}
        </p>
      </template>
      <div v-if="loading" role="status">
        <span class="sr-only">{{ labels.loading }}</span>
        <UiSkeleton class="h-40 w-full motion-reduce:animate-none" />
      </div>
      <div v-else-if="error" class="space-y-3">
        <p role="alert">{{ error }}</p>
        <UiButton class="min-h-11" @click="$emit('retry')">{{ labels.retry }}</UiButton>
      </div>
      <div v-else-if="!profile && !visibleSections().length">
        <slot name="empty"
          ><p>{{ labels.empty }}</p></slot
        >
      </div>
      <div v-else class="space-y-4">
        <UiCard v-if="profile" class="py-4.5">
          <UiCardContent class="flex flex-wrap items-center gap-4.5 px-4.5">
            <CustomAvatar
              :account-id="profile.id"
              :identity="profile.name || profile.email || ''"
              :picture-url="profile.pictureUrl"
              decorative
              class="size-17 text-[1.625rem] font-bold"
            />
            <div class="min-w-0 flex-1">
              <p v-if="profile.name" class="text-lg font-semibold">{{ profile.name }}</p>
              <p v-if="profile.email" class="text-sm text-muted-foreground">{{ profile.email }}</p>
              <p v-if="profile.detail" class="text-sm text-muted-foreground">
                {{ profile.detail }}
              </p>
            </div>
            <CustomDetailPanel
              v-if="panels?.profile && $slots.profile"
              :key="profile.id"
              :title="panels.profile.label"
              :close-label="labels.close"
              :address="{ key: 'panel', value: 'profile' }"
            >
              <template #trigger>
                <UiButton
                  variant="outline"
                  class="h-auto min-h-11 whitespace-normal max-sm:w-full md:min-h-9"
                  >{{ panels.profile.label }}</UiButton
                >
              </template>
              <template #default="{ close }">
                <div data-ui-account-panel><slot name="profile" :close="close" /></div>
              </template>
            </CustomDetailPanel>
          </UiCardContent>
        </UiCard>
        <div
          v-if="visibleSections().length"
          class="grid gap-4 @3xl/page-frame:grid-cols-2"
          data-layout-group
        >
          <CustomSettingsCard
            v-for="section in visibleSections()"
            :key="section.id"
            :title="labels[section.id]"
            class="gap-0.5 py-4.5 *:px-4.5 [&_h2]:text-[0.9375rem]/5.5 **:data-[slot=card-action]:-my-[0.6875rem] [&_[data-slot=card-action]_button]:px-0 [&_[data-slot=card-action]_button]:text-[0.8125rem] [&_[data-slot=card-action]_button]:font-normal"
          >
            <template v-if="section.id === 'devices' && $slots['devices-action']" #action>
              <slot name="devices-action" />
            </template>
            <slot v-if="section.id === 'devices'" name="devices" />
            <CustomAccountAppearance v-else-if="section.id === 'appearance'"
              ><slot name="appearance"
            /></CustomAccountAppearance>
            <ul v-else class="divide-y">
              <li v-for="item in section.items" :key="item.id">
                <CustomSettingsRow
                  v-if="item.id === 'second-factor' && secondFactorEnabled !== undefined"
                  class="py-2.5"
                >
                  <div class="flex items-center gap-3">
                    <CustomMark :color-key="item.id" :tone="item.tone" soft class="size-9!"
                      ><component :is="item.icon" class="size-4.5"
                    /></CustomMark>
                    <div class="min-w-0">
                      <p class="text-[0.9375rem]/5.5 font-semibold">{{ item.label }}</p>
                      <p v-if="item.summary" class="text-sm text-muted-foreground">
                        {{ item.summary }}
                      </p>
                    </div>
                  </div>
                  <template #control>
                    <CustomDetailPanel
                      :key="profile?.id"
                      :title="item.label"
                      :close-label="labels.close"
                      :address="{ key: 'panel', value: item.id }"
                    >
                      <template #trigger>
                        <!-- The trigger replaces data-state, so the track takes its color from aria-checked. -->
                        <UiSwitch
                          :model-value="secondFactorEnabled"
                          :aria-label="item.label"
                          class="h-5.5 w-9.5 bg-input px-0.5 aria-checked:bg-primary [&>[data-state=checked]]:translate-x-4"
                        />
                      </template>
                      <template #default="{ close }">
                        <div data-ui-account-panel><slot :name="item.id" :close="close" /></div>
                      </template>
                    </CustomDetailPanel>
                  </template>
                </CustomSettingsRow>
                <CustomDetailPanel
                  v-else
                  :key="profile?.id"
                  :title="item.label"
                  :close-label="labels.close"
                  :address="{ key: 'panel', value: item.id }"
                >
                  <template #trigger>
                    <UiButton
                      variant="ghost"
                      class="-mx-2 h-auto min-h-11 w-[calc(100%+1rem)] justify-start gap-3 px-2! py-2.5 text-left whitespace-normal"
                    >
                      <CustomMark :color-key="item.id" :tone="item.tone" soft class="size-9!"
                        ><component :is="item.icon" class="size-4.5"
                      /></CustomMark>
                      <span class="min-w-0 flex-1 wrap-anywhere">
                        <span class="block text-[0.9375rem]/5.5 font-semibold">{{
                          item.label
                        }}</span>
                        <span
                          v-if="item.summary"
                          class="block text-sm font-normal text-muted-foreground"
                          >{{ item.summary }}</span
                        >
                      </span>
                      <ChevronRight class="text-muted-foreground" aria-hidden="true" />
                    </UiButton>
                  </template>
                  <template #default="{ close }">
                    <div data-ui-account-panel><slot :name="item.id" :close="close" /></div>
                  </template>
                </CustomDetailPanel>
              </li>
            </ul>
          </CustomSettingsCard>
        </div>
      </div>
    </CustomPageFrame>
  </div>
</template>
