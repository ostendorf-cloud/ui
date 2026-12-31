<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{ overviewHeading: 'h1' | 'h2' }>()
const periods = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August']
</script>

<template>
  <div class="min-w-0 space-y-10" data-frame-room>
    <CustomPageFrame id="overview" kind="full">
      <template #header>
        <component :is="overviewHeading" class="text-2xl font-semibold">Billing overview</component>
      </template>
      <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-4">
        <UiCard v-for="(month, index) in periods" :key="month" class="px-6">
          <component :is="overviewHeading === 'h1' ? 'h2' : 'h3'" class="font-medium">
            {{ month }}
          </component>
          <p class="text-lg tabular-nums">${{ (index + 2) * 125 }}</p>
        </UiCard>
      </div>
    </CustomPageFrame>
    <CustomPageFrame id="invoice" kind="split" class="max-w-[1120px]">
      <template #header><h2 class="text-xl font-semibold">Invoice</h2></template>
      <UiCard data-invoice-form class="px-6 @3xl/page-frame:min-h-32">
        <label class="grid max-w-md gap-2">Reference <UiInput value="INV-008" /></label>
      </UiCard>
      <template #aside>
        <UiCard class="px-6 @3xl/page-frame:min-h-32">
          <h3 class="font-medium">Summary</h3>
          <p class="tabular-nums">$1,125 due</p>
        </UiCard>
      </template>
    </CustomPageFrame>
    <CustomPageFrame id="notes" kind="reading">
      <h2 class="mb-2 text-xl font-semibold">Notes</h2>
      <p>Invoices include a payment reference. The reference links the payment to its invoice.</p>
    </CustomPageFrame>
  </div>
</template>
