<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// The components for which reka-ui adds a style element at run time. scripts/check_csp.ts drives
// this page under a strict content security policy.
const frameworks = ['Nuxt', 'Vue', 'Svelte', 'Astro']
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Content policy</h1>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Scroll area</h2>
      <UiScrollArea class="h-40 max-w-md rounded-md border p-3">
        <p v-for="n in 20" :key="n" class="py-1 text-sm">Line {{ n }}</p>
      </UiScrollArea>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Resizable</h2>
      <UiResizablePanelGroup direction="horizontal" class="h-40 max-w-md rounded-md border">
        <UiResizablePanel :default-size="50" :min-size="20" class="p-3 text-sm">
          One
        </UiResizablePanel>
        <UiResizableHandle with-handle />
        <UiResizablePanel :default-size="50" :min-size="20" class="p-3 text-sm">
          Two
        </UiResizablePanel>
      </UiResizablePanelGroup>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Select</h2>
      <UiSelect>
        <UiSelectTrigger class="w-full max-w-xs" aria-label="Framework">
          <UiSelectValue placeholder="Pick a framework" />
        </UiSelectTrigger>
        <UiSelectContent>
          <UiSelectItem v-for="f in frameworks" :key="f" :value="f">{{ f }}</UiSelectItem>
        </UiSelectContent>
      </UiSelect>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Combobox</h2>
      <UiCombobox>
        <UiComboboxAnchor class="flex max-w-xs items-center gap-2">
          <UiComboboxInput placeholder="Search a framework" />
          <UiComboboxTrigger as-child>
            <UiButton variant="outline" size="sm">Show all</UiButton>
          </UiComboboxTrigger>
        </UiComboboxAnchor>
        <UiComboboxList>
          <UiComboboxViewport>
            <UiComboboxEmpty>Nothing found.</UiComboboxEmpty>
            <UiComboboxGroup>
              <UiComboboxItem v-for="f in frameworks" :key="f" :value="f">{{ f }}</UiComboboxItem>
            </UiComboboxGroup>
          </UiComboboxViewport>
        </UiComboboxList>
      </UiCombobox>
    </section>
  </div>
</template>
