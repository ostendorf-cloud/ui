<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Bold, Italic, Mail, Underline } from '@lucide/vue'

const variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Actions</h1>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Button</h2>
      <div class="flex flex-wrap items-center gap-3">
        <UiButton v-for="variant in variants" :key="variant" :variant="variant">
          {{ variant }}
        </UiButton>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <UiButton size="xs">Extra small</UiButton>
        <UiButton size="sm">Small</UiButton>
        <UiButton>Default</UiButton>
        <UiButton size="lg">Large</UiButton>
        <UiButton size="icon" aria-label="Mail"><Mail /></UiButton>
        <UiButton><Mail /> With icon</UiButton>
        <UiButton disabled>Disabled</UiButton>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Button group</h2>
      <UiButtonGroup>
        <UiButton variant="outline">Left</UiButton>
        <UiButton variant="outline">Middle</UiButton>
        <UiButton variant="outline">Right</UiButton>
      </UiButtonGroup>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Toggle and toggle group</h2>
      <div class="flex flex-wrap items-center gap-6">
        <UiToggle aria-label="Bold"><Bold /></UiToggle>
        <UiToggle variant="outline" aria-label="Italic"><Italic /></UiToggle>
        <UiToggleGroup type="multiple" variant="outline">
          <UiToggleGroupItem value="bold" aria-label="Bold"><Bold /></UiToggleGroupItem>
          <UiToggleGroupItem value="italic" aria-label="Italic"><Italic /></UiToggleGroupItem>
          <UiToggleGroupItem value="underline" aria-label="Underline"
            ><Underline
          /></UiToggleGroupItem>
        </UiToggleGroup>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Badge, keyboard key and spinner</h2>
      <div class="flex flex-wrap items-center gap-3">
        <UiBadge>Default</UiBadge>
        <UiBadge variant="secondary">Secondary</UiBadge>
        <UiBadge variant="outline">Outline</UiBadge>
        <UiBadge variant="destructive">Destructive</UiBadge>
        <UiKbd>K</UiKbd>
        <UiSpinner />
      </div>
    </section>
  </div>
</template>
