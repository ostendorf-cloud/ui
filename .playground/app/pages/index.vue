<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-semibold">Playground</h1>
    <p class="max-w-prose text-muted-foreground">
      Every component of the library on one page per group. Switch between light, dark and system in
      the header and check each page in both themes.
    </p>
    <ul class="grid gap-3 sm:grid-cols-2">
      <li
        v-for="group in [
          'actions',
          'forms',
          'overlays',
          'navigation',
          'data',
          'charts',
          'conversation',
          'custom',
        ]"
        :key="group"
      >
        <UiButton variant="outline" class="w-full justify-start" as-child>
          <NuxtLink :to="`/${group}`" class="capitalize">{{ group }}</NuxtLink>
        </UiButton>
      </li>
    </ul>
  </div>
</template>
