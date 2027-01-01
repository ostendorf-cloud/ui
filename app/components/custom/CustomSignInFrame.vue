<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{
  label: string
  heading?: string
  primary?: boolean
  legal?: { href: string; label: string }[]
}>()
const root = ref<HTMLElement>()
defineExpose({ root })
</script>
<template>
  <section ref="root" class="mx-auto grid w-full max-w-sm min-w-0 gap-5" :aria-label="label">
    <slot name="return">
      <header class="grid justify-items-center gap-3 text-center">
        <slot name="logo" />
        <component :is="primary ? 'h1' : 'h2'" class="text-2xl font-semibold tracking-tight">{{
          heading
        }}</component>
      </header>

      <slot />
      <footer
        v-if="legal?.length"
        class="flex flex-wrap justify-center gap-4 text-xs text-muted-foreground"
      >
        <a
          v-for="item in legal"
          :key="item.href"
          class="underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
          :href="item.href"
          >{{ item.label }}</a
        >
      </footer>
    </slot>
  </section>
</template>
