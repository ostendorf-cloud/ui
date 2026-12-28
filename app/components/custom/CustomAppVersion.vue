<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { hasVersion, type AppVersion } from '#ui/app-version'

const props = defineProps<{ version?: AppVersion }>()
const display = computed(() => {
  const version = props.version
  if (!hasVersion(version)) return
  if (version.kind === 'build') return { text: version.value, label: version.label }
  const value = version.value.trim()
  return {
    text: value.startsWith('v') ? value : `v${value}`,
    label: version.label,
    url: version.releaseNotesUrl?.trim(),
  }
})
</script>

<template>
  <span v-if="display" class="inline-block max-w-full wrap-anywhere">
    <a
      v-for="url in display.url ? [display.url] : []"
      :key="url"
      :data-ss-any="url"
      :href="url"
      class="peer rounded-sm underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      ><span class="sr-only">{{ display.label }}</span
      ><span aria-hidden="true">{{ display.text }}</span></a
    >
    <span class="text-muted-foreground peer-[:any-link]:hidden">
      <span class="sr-only">{{ display.label }}</span><span aria-hidden="true">{{
        display.text
      }}</span>
    </span>
  </span>
</template>
