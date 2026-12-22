<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Replacement for ui/chart/ChartStyle.vue, swapped in by plugin.ts. Based on shadcn-vue (MIT). The
     original renders a style element, which `style-src 'self'` blocks. This one adds the same rules as a
     constructed style sheet. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { THEMES, useChart } from '#ui/components/ui/chart'

const props = defineProps<{
  id?: string
}>()

const { config } = useChart()

const rules = computed(() => {
  const colors = Object.entries(config.value).filter(([, item]) => item.theme || item.color)
  if (!colors.length) return ''
  return Object.entries(THEMES)
    .map(([theme, prefix]) => {
      const variables = colors
        .map(([key, item]) => {
          const color = item.theme?.[theme as keyof typeof THEMES] || item.color
          return color ? `  --color-${key}: ${color};` : null
        })
        .join('\n')
      return `${prefix} [data-chart=${props.id}] {\n${variables}\n}`
    })
    .join('\n')
})

let sheet: CSSStyleSheet | undefined

onMounted(() => {
  const added = new CSSStyleSheet()
  added.replaceSync(rules.value)
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, added]
  sheet = added
})

watch(rules, (text) => sheet?.replaceSync(text))

onBeforeUnmount(() => {
  document.adoptedStyleSheets = document.adoptedStyleSheets.filter((other) => other !== sheet)
})
</script>

<template>
  <!-- Nothing to show. The empty branch gives the server and the client the same placeholder. -->
  <slot v-if="false" />
</template>
