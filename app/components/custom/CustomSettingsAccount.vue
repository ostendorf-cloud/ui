<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { SettingsLabels } from '#ui/settings'
import type { AccountLabels, AccountState } from '#ui/accounts'
import { settingsActive } from '#ui/settings/panel'
const props = defineProps<{
  labels: SettingsLabels
  displayName: string
  email?: string
  management?: { state: AccountState; labels: AccountLabels; locale: string }
}>()
const emit = defineEmits<{ logoutAll: [] }>()
const active = inject(
  settingsActive,
  computed(() => true),
)
const completed = ref(false)
watch(
  () => props.management?.state,
  (state, _, cleanup) => {
    completed.value = false
    if (!state) return
    const stop = watch(
      () => state.logoutAllCount,
      () => {
        completed.value = true
        emit('logoutAll')
      },
    )
    cleanup(stop)
  },
  { immediate: true },
)
</script>
<template>
  <CustomSettingsCard data-ui-account-part="profile" :title="labels.account">
    <div v-if="displayName || email">
      <p v-if="displayName" class="font-medium">{{ displayName }}</p>
      <p v-if="email" class="text-sm text-muted-foreground">{{ email }}</p>
    </div>
    <slot />
    <template v-if="management && !management.state.returning">
      <CustomAccountProviders
        v-if="management.labels.manageProvider && management.state.snapshot?.methods"
        :identities="management.state.snapshot.methods.identities.items"
        :unknown-provider="management.labels.unknownProvider"
        :manage="management.labels.manageProvider"
      />
      <CustomAccountSessions
        v-if="
          active &&
          management.state.sessions &&
          management.state.snapshot?.account &&
          management.labels.sessions
        "
        :key="management.state.snapshot.account.id"
        :state="management.state"
        :labels="management.labels.sessions"
        :locale="management.locale"
      />
      <p v-else-if="completed && management.labels.sessions" role="status">
        {{ management.labels.sessions.loggedOut }}
      </p>
    </template>
  </CustomSettingsCard>
</template>
