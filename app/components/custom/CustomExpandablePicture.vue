<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import {
  DialogContent,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from 'reka-ui'

const props = defineProps<{
  previewSrc: string
  previewDarkSrc?: string
  fullSrc: string
  fullDarkSrc?: string
  alt: string
  openLabel: string
  closeLabel: string
  width: number
  height: number
}>()

const base = useRuntimeConfig().app.baseURL.replace(/\/?$/, '/')
const mode = useColorMode()
const mounted = ref(false)
const open = ref(false)
onMounted(() => {
  mounted.value = true
})

function asset(source: string) {
  // Check encoded separators and dot segments before joining a public path to the app base.
  const path = source.trim()
  if (
    !path ||
    path.startsWith('//') ||
    /[:\\?#]|%(?:25|2e|2f|5c)|\s/i.test(path) ||
    path.split('/').includes('..')
  )
    return
  const local = path.startsWith(base) ? path.slice(base.length) : path.replace(/^\//, '')
  if (local && !local.startsWith('/')) return base + local
}

const preview = computed(() =>
  asset(mode.value === 'dark' ? (props.previewDarkSrc ?? props.previewSrc) : props.previewSrc),
)
const full = computed(() =>
  asset(mode.value === 'dark' ? (props.fullDarkSrc ?? props.fullSrc) : props.fullSrc),
)
const sized = computed(() => [props.width, props.height].every((n) => Number.isFinite(n) && n > 0))
</script>

<template>
  <DialogRoot v-if="sized" v-model:open="open">
    <DialogTrigger as-child>
      <button
        type="button"
        class="relative block w-full cursor-zoom-in rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        :aria-label="openLabel"
        :disabled="!mounted || !preview || !full"
      >
        <!-- Reserve the ratio without an inline style or a theme-dependent request during SSR. -->
        <svg aria-hidden="true" class="block h-auto w-full" :viewBox="`0 0 ${width} ${height}`" />
        <img
          v-if="mounted && preview"
          class="absolute inset-0 size-full object-contain"
          :src="preview"
          :width="width"
          :height="height"
          :alt="alt"
        />
      </button>
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay data-slot="dialog-overlay" class="fixed inset-0 z-50 bg-foreground/60" />
      <DialogContent
        data-slot="dialog-content"
        :aria-describedby="undefined"
        class="fixed top-1/2 left-1/2 z-50 w-max min-w-20 max-w-[calc(100%-2rem)] -translate-1/2 rounded-lg bg-background p-4 pt-16 text-foreground shadow-lg"
      >
        <DialogTitle class="sr-only">{{ openLabel }}</DialogTitle>
        <CustomDialogClose :label="closeLabel" />
        <img
          v-if="open && full"
          class="max-h-[calc(100dvh-7rem)] max-w-full object-contain"
          :src="full"
          :alt="alt"
        />
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
