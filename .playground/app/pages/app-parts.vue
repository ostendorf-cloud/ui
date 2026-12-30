<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Building2, CircleCheck, Wallet } from '@lucide/vue'
const choice = ref('monthly')
const selection = reactive({ group: 'account', sort: 'recent' })
const decision = ref(true)
const figures = [
  { label: 'Available', value: '€2,450.00', detail: 'Across two accounts' },
  { label: 'Expected income', value: '€1,220.00' },
  { label: 'Expected expenses', value: '€980.00' },
  { label: 'Daily balance', value: '€2,690.00' },
]
const menuGroups = [
  {
    key: 'group',
    label: 'Group by',
    options: [
      { value: 'account', label: 'Account' },
      { value: 'none', label: 'No grouping' },
    ],
  },
  {
    key: 'sort',
    label: 'Sort by',
    options: [
      { value: 'recent', label: 'Most recent' },
      { value: 'amount', label: 'Amount' },
    ],
  },
]
function select(key: string, value: string) {
  if (key === 'group' || key === 'sort') selection[key] = value
}
</script>

<template>
  <CustomPageFrame kind="full">
    <div class="space-y-8">
      <header class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold">Accounts and connections</h1>
          <p class="text-sm text-muted-foreground">
            Review balances and manage connected accounts.
          </p>
        </div>
        <CustomListMenu
          label="View options"
          :groups="menuGroups"
          :selection="selection"
          @select="select"
        />
      </header>
      <CustomFigureStrip :figures="figures" />

      <section aria-labelledby="accounts" class="space-y-3">
        <h2 id="accounts" class="text-lg font-semibold">Upcoming transactions</h2>
        <p v-if="selection.group === 'account'" class="text-sm text-muted-foreground">
          Everyday account
        </p>
        <div class="grid gap-2">
          <CustomDetailPanel
            title="Studio rental"
            description="Monthly payment from the Everyday account."
            close-label="Close details"
            :address="{ key: 'transaction', value: 'studio' }"
          >
            <template #trigger>
              <CustomDetailRow
                title="Studio rental"
                subtitle="Everyday account"
                :columns="[
                  { label: 'Due', value: '5 January' },
                  { label: 'Category', value: 'Workspace' },
                ]"
                amount="−€480.00"
                state="Expected"
              >
                <template #mark
                  ><CustomMark color-key="studio"><Building2 class="size-5" /></CustomMark
                ></template>
              </CustomDetailRow>
            </template>
            <dl class="space-y-2 rounded-lg border p-4">
              <dt class="flex items-center gap-3 text-sm text-muted-foreground">
                <CustomMark color-key="studio" initials="SR" />
                Expected on 5 January
              </dt>
              <dd class="text-xl font-semibold">−€480.00</dd>
            </dl>
          </CustomDetailPanel>
          <CustomDetailPanel
            title="Invoice from Willow Studio"
            close-label="Close details"
            :address="{ key: 'transaction', value: 'willow' }"
          >
            <template #trigger>
              <CustomDetailRow
                title="Willow Studio"
                subtitle="Everyday account"
                :columns="[
                  { label: 'Due', value: '8 January' },
                  { label: 'Category', value: 'Invoice' },
                ]"
                amount="+€1,220.00"
                :state="decision ? 'Needs review' : 'Reviewed'"
                :class="{ 'order-first': selection.sort === 'amount' }"
              >
                <template #mark><CustomMark color-key="willow" initials="WS" /></template>
                <template v-if="decision" #decision>
                  <UiButton variant="outline" type="button" @click="decision = false"
                    >Dismiss</UiButton
                  >
                  <UiButton type="button" @click="decision = false">Accept</UiButton>
                </template>
              </CustomDetailRow>
            </template>
            <p>Expected on 8 January</p>
          </CustomDetailPanel>
        </div>
      </section>

      <section aria-labelledby="connections" class="space-y-3">
        <h2 id="connections" class="text-lg font-semibold">Connections</h2>
        <div class="grid gap-3 sm:grid-cols-2">
          <CustomDetailPanel
            title="North Bank"
            close-label="Close connection"
            :address="{ key: 'connection', value: 'north-bank' }"
          >
            <template #trigger>
              <CustomConnectionTile
                title="North Bank"
                state="Connected"
                last-sync="Last synced today at 09:00"
              >
                <template #mark
                  ><CustomMark color-key="north-bank" tone="teal" logo="/north-bank.svg" />
                </template>
              </CustomConnectionTile>
            </template>
            <p>Everyday account</p>
          </CustomDetailPanel>
          <CustomDetailPanel
            title="Connect a bank"
            close-label="Close connection"
            :address="{ key: 'connection', value: 'new' }"
          >
            <template #trigger>
              <CustomAddTile
                title="Connect a bank"
                description="Bring in balances and transactions."
              />
            </template>
            <p>Choose your bank to connect an account.</p>
          </CustomDetailPanel>
        </div>
      </section>

      <CustomChoiceTiles
        v-model="choice"
        label="Statement frequency"
        :choices="[
          { value: 'monthly', label: 'Monthly', description: 'One statement per month.' },
          {
            value: 'weekly',
            label: 'Weekly',
            description: 'Unavailable for this account.',
            disabled: true,
          },
          { value: 'yearly', label: 'Yearly', description: 'One statement per year.' },
        ]"
      >
        <template #mark="{ value }">
          <CustomMark :color-key="value"
            ><CircleCheck v-if="value === 'monthly'" class="size-5" /><Wallet v-else class="size-5"
          /></CustomMark>
        </template>
      </CustomChoiceTiles>
    </div>
  </CustomPageFrame>
</template>
