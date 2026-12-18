<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { VisAxis, VisLine, VisXYContainer } from '@unovis/vue'
import { Inbox, Info } from '@lucide/vue'
import type { ChartConfig } from '#ui/components/ui/chart'

const rows = [
  { id: 'T-1', title: 'Write the contract', status: 'Done', amount: 12 },
  { id: 'T-2', title: 'Build the runner', status: 'Running', amount: 48 },
  { id: 'T-3', title: 'Review the plan', status: 'Waiting', amount: 7 },
]

const points = [
  { x: 0, y: 4 },
  { x: 1, y: 9 },
  { x: 2, y: 6 },
  { x: 3, y: 12 },
  { x: 4, y: 10 },
]
const chartConfig = { value: { label: 'Value', color: 'var(--chart-1)' } } satisfies ChartConfig

const open = ref(true)
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Data display</h1>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Card</h2>
      <UiCard class="max-w-sm">
        <UiCardHeader>
          <UiCardTitle>Weekly summary</UiCardTitle>
          <UiCardDescription>Tasks finished since Monday.</UiCardDescription>
          <UiCardAction><UiBadge variant="secondary">New</UiBadge></UiCardAction>
        </UiCardHeader>
        <UiCardContent class="text-3xl font-semibold tabular-nums">24</UiCardContent>
        <UiCardFooter><UiButton variant="outline" size="sm">Details</UiButton></UiCardFooter>
      </UiCard>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Alert</h2>
      <div class="flex max-w-lg flex-col gap-3">
        <UiAlert>
          <Info />
          <UiAlertTitle>Heads up</UiAlertTitle>
          <UiAlertDescription>A change needs your attention.</UiAlertDescription>
        </UiAlert>
        <UiAlert variant="destructive">
          <Info />
          <UiAlertTitle>Failed</UiAlertTitle>
          <UiAlertDescription>The run stopped with an error.</UiAlertDescription>
        </UiAlert>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Table</h2>
      <div class="rounded-md border">
        <UiTable>
          <UiTableCaption>Tasks of the week</UiTableCaption>
          <UiTableHeader>
            <UiTableRow>
              <UiTableHead>Id</UiTableHead>
              <UiTableHead>Title</UiTableHead>
              <UiTableHead>Status</UiTableHead>
              <UiTableHead class="text-right">Minutes</UiTableHead>
            </UiTableRow>
          </UiTableHeader>
          <UiTableBody>
            <UiTableRow v-for="row in rows" :key="row.id">
              <UiTableCell>{{ row.id }}</UiTableCell>
              <UiTableCell>{{ row.title }}</UiTableCell>
              <UiTableCell>{{ row.status }}</UiTableCell>
              <UiTableCell class="text-right tabular-nums">{{ row.amount }}</UiTableCell>
            </UiTableRow>
          </UiTableBody>
        </UiTable>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Avatar, skeleton, separator and progress</h2>
      <div class="flex flex-wrap items-center gap-6">
        <UiAvatar>
          <UiAvatarImage src="" alt="" />
          <UiAvatarFallback>AL</UiAvatarFallback>
        </UiAvatar>
        <div class="space-y-2">
          <UiSkeleton class="h-4 w-48" />
          <UiSkeleton class="h-4 w-32" />
        </div>
        <div class="flex h-6 items-center gap-3 text-sm">
          One <UiSeparator orientation="vertical" /> Two
          <UiSeparator orientation="vertical" /> Three
        </div>
        <UiProgress :model-value="60" class="w-48" aria-label="Progress" />
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Accordion and collapsible</h2>
      <div class="grid max-w-lg gap-6">
        <UiAccordion type="single" collapsible default-value="a">
          <UiAccordionItem value="a">
            <UiAccordionTrigger>What is a layer?</UiAccordionTrigger>
            <UiAccordionContent>A directory of files that an app extends.</UiAccordionContent>
          </UiAccordionItem>
          <UiAccordionItem value="b">
            <UiAccordionTrigger>How are tokens changed?</UiAccordionTrigger>
            <UiAccordionContent>The app overrides the CSS variables.</UiAccordionContent>
          </UiAccordionItem>
        </UiAccordion>
        <UiCollapsible v-model:open="open">
          <UiCollapsibleTrigger as-child>
            <UiButton variant="outline" size="sm">{{ open ? 'Hide' : 'Show' }} details</UiButton>
          </UiCollapsibleTrigger>
          <UiCollapsibleContent class="pt-2 text-sm text-muted-foreground">
            The collapsible content.
          </UiCollapsibleContent>
        </UiCollapsible>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Item and empty state</h2>
      <div class="grid gap-6 md:grid-cols-2">
        <UiItemGroup class="rounded-md border">
          <UiItem v-for="row in rows" :key="row.id">
            <UiItemContent>
              <UiItemTitle>{{ row.title }}</UiItemTitle>
              <UiItemDescription>{{ row.status }}</UiItemDescription>
            </UiItemContent>
            <UiItemActions><UiButton variant="outline" size="sm">Open</UiButton></UiItemActions>
          </UiItem>
        </UiItemGroup>
        <UiEmpty class="rounded-md border">
          <UiEmptyHeader>
            <UiEmptyMedia variant="icon"><Inbox /></UiEmptyMedia>
            <UiEmptyTitle>No tasks</UiEmptyTitle>
            <UiEmptyDescription>New tasks show up here.</UiEmptyDescription>
          </UiEmptyHeader>
          <UiEmptyContent><UiButton size="sm">New task</UiButton></UiEmptyContent>
        </UiEmpty>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Scroll area, aspect ratio and resizable</h2>
      <div class="grid gap-6 md:grid-cols-3">
        <UiScrollArea class="h-40 rounded-md border p-3">
          <p v-for="n in 20" :key="n" class="py-1 text-sm">Line {{ n }}</p>
        </UiScrollArea>
        <UiAspectRatio
          :ratio="16 / 9"
          class="flex items-center justify-center rounded-md bg-muted text-sm"
        >
          16 to 9
        </UiAspectRatio>
        <UiResizablePanelGroup direction="horizontal" class="h-40 rounded-md border">
          <UiResizablePanel :default-size="50" class="p-3 text-sm">One</UiResizablePanel>
          <UiResizableHandle with-handle />
          <UiResizablePanel :default-size="50" class="p-3 text-sm">Two</UiResizablePanel>
        </UiResizablePanelGroup>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Carousel</h2>
      <UiCarousel class="mx-12 max-w-xs">
        <UiCarouselContent>
          <UiCarouselItem v-for="n in 4" :key="n">
            <div
              class="flex h-32 items-center justify-center rounded-md border text-2xl tabular-nums"
            >
              {{ n }}
            </div>
          </UiCarouselItem>
        </UiCarouselContent>
        <UiCarouselPrevious />
        <UiCarouselNext />
      </UiCarousel>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Chart</h2>
      <UiChartContainer :config="chartConfig" class="h-48 max-w-lg">
        <VisXYContainer :data="points">
          <VisLine
            :x="(d: (typeof points)[number]) => d.x"
            :y="(d: (typeof points)[number]) => d.y"
            color="var(--color-value)"
          />
          <VisAxis type="x" />
          <VisAxis type="y" />
        </VisXYContainer>
      </UiChartContainer>
    </section>
  </div>
</template>
