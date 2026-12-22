<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { VisAxis, VisLine, VisXYContainer } from '@unovis/vue'
import { ChartTooltipContent, componentToString } from '#ui/components/ui/chart'
import type { ChartConfig } from '#ui/components/ui/chart'

// The tooltip shows the fields that are named like a key of the config.
const points = [
  { x: 0, value: 4 },
  { x: 1, value: 9 },
  { x: 2, value: 6 },
  { x: 3, value: 12 },
  { x: 4, value: 10 },
]
const chartConfig = { value: { label: 'Value', color: 'var(--chart-1)' } } satisfies ChartConfig

const x = (d: (typeof points)[number]) => d.x
const y = (d: (typeof points)[number]) => d.value
const template = componentToString(chartConfig, ChartTooltipContent, { labelKey: 'x' })
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Charts</h1>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Line with tooltip</h2>
      <UiChartContainer :config="chartConfig" class="h-48 max-w-lg">
        <VisXYContainer :data="points">
          <VisLine :x="x" :y="y" color="var(--color-value)" />
          <VisAxis type="x" />
          <VisAxis type="y" />
          <UiChartTooltip />
          <UiChartCrosshair :x="x" :y="y" :template="template" color="var(--color-value)" />
        </VisXYContainer>
      </UiChartContainer>
    </section>
  </div>
</template>
