<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { CircleCheck, Wallet } from '@lucide/vue'
const choice = ref('monthly')
const selection = reactive({ group: 'account', sort: 'recent' })
const decision = ref(true)
const expired = ref(true)
const figures = [
  { label: 'Available', value: '€2,450.00', detail: 'Across two accounts' },
  { label: 'Expected income', value: '€4,120.00', tone: 'income' as const },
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
        <CustomDetailList>
          <CustomDetailPanel
            title="Example Company"
            description="Income · Salary"
            close-label="Close details"
            :address="{ key: 'transaction', value: 'studio' }"
          >
            <template #trigger>
              <CustomDetailRow
                title="Example Company"
                subtitle="Everyday account"
                :columns="[
                  { label: 'Due', value: '5 January' },
                  { label: 'Category', value: 'Salary' },
                ]"
                amount="+€2,900.00"
                tone="income"
                state="Expected"
              >
                <template #mark
                  ><CustomMark color-key="studio" tone="green" initials="EC"
                /></template>
              </CustomDetailRow>
            </template>
            <template #mark><CustomMark color-key="studio" tone="green" initials="EC" /></template>
            <div>
              <p class="text-3xl font-semibold text-success">+€2,900.00</p>
              <p class="text-sm text-muted-foreground">Monthly, expected on 5 January 2027</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <UiButton>Edit</UiButton>
              <UiButton variant="outline">Documents (1)</UiButton>
            </div>
            <dl class="grid grid-cols-[1fr_2fr] gap-2 text-sm">
              <dt class="text-muted-foreground">Account</dt>
              <dd>Everyday account</dd>
              <dt class="text-muted-foreground">Category</dt>
              <dd>Income › Salary</dd>
              <dt class="text-muted-foreground">Since</dt>
              <dd>1 March 2024</dd>
            </dl>
            <h3 class="pt-3 font-semibold">Recent payments</h3>
            <dl class="divide-y border-b text-sm">
              <div
                v-for="(date, index) in ['5 December 2026', '5 November 2026', '5 October 2026']"
                :key="date"
                class="flex justify-between py-3"
              >
                <dt>{{ date }}</dt>
                <dd class="text-success">{{ index === 2 ? '+€2,850.00' : '+€2,900.00' }}</dd>
              </div>
            </dl>
            <UiButton variant="outline" class="text-destructive">Delete</UiButton>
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
                tone="income"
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
        </CustomDetailList>
      </section>

      <section aria-labelledby="connections" class="space-y-3">
        <h2 id="connections" class="text-lg font-semibold">Connections</h2>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <CustomDetailPanel
            title="North Bank"
            close-label="Close connection"
            :address="{ key: 'connection', value: 'north-bank' }"
          >
            <template #trigger>
              <CustomConnectionTile
                title="North Bank"
                state="Connected"
                tone="success"
                access="Bank access · Personal"
                accounts="4 of 5 accounts active"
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
            title="West Bank"
            close-label="Close connection"
            :address="{ key: 'connection', value: 'west-bank' }"
          >
            <template #trigger>
              <CustomConnectionTile
                title="West Bank"
                access="Bank access · Household"
                accounts="2 accounts active"
                last-sync="Last synced on 27 December"
                :state="expired ? 'Consent expired' : 'Connected'"
                :tone="expired ? 'destructive' : 'success'"
                :action="expired ? 'Renew' : undefined"
                @action="expired = false"
              >
                <template #mark
                  ><CustomMark color-key="west-bank" tone="red" initials="WB"
                /></template>
              </CustomConnectionTile>
            </template>
            <p>Household account</p>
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

      <div class="flex flex-wrap gap-3">
        <CustomMark
          v-for="tone in [
            'blue',
            'teal',
            'violet',
            'amber',
            'green',
            'red',
            'slate',
            'indigo',
            'pink',
          ] as const"
          :key="tone"
          :color-key="tone"
          :tone="tone"
          :initials="tone.slice(0, 2).toUpperCase()"
        />
      </div>
      <div class="flex flex-wrap gap-3">
        <CustomMark
          v-for="tone in [
            'blue',
            'teal',
            'violet',
            'amber',
            'green',
            'red',
            'slate',
            'indigo',
            'pink',
          ] as const"
          :key="tone"
          :color-key="tone"
          :tone="tone"
          soft
          :initials="tone.slice(0, 2).toUpperCase()"
        />
      </div>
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
