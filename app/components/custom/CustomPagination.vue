<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal } from '@lucide/vue'

// The upstream pagination parts and Reka UI set accessible names in English by default. This
// component composes the parts and takes every name from a prop.
const props = withDefaults(
  defineProps<{
    /** Number of items in total. */
    total: number
    /** Number of items on one page. */
    itemsPerPage: number
    /** The accessible name of the navigation, for example "Pagination". */
    label: string
    /** The accessible name of a page button, for example "Page 3". */
    pageLabel: (page: number) => string
    /** The text of the previous button. */
    previousLabel: string
    /** The text of the next button. */
    nextLabel: string
    /** The accessible name of the button for the first page. */
    firstLabel: string
    /** The accessible name of the button for the last page. */
    lastLabel: string
    /** The hidden text of the ellipsis between page numbers. */
    ellipsisLabel: string
    /** Shows the buttons for the first and the last page. */
    showEdges?: boolean
    siblingCount?: number
    class?: HTMLAttributes['class']
  }>(),
  { showEdges: false, siblingCount: 1, class: undefined },
)

const page = defineModel<number>('page', { default: 1 })
</script>

<template>
  <UiPagination
    v-slot="{ page: current }"
    v-model:page="page"
    :aria-label="label"
    :total="total"
    :items-per-page="itemsPerPage"
    :sibling-count="siblingCount"
    :class="props.class"
  >
    <UiPaginationContent v-slot="{ items }" class="flex-wrap justify-center">
      <UiPaginationFirst v-if="showEdges" :aria-label="firstLabel">
        <ChevronsLeft />
      </UiPaginationFirst>
      <UiPaginationPrevious :aria-label="previousLabel">
        <ChevronLeft />
        <span class="hidden sm:block">{{ previousLabel }}</span>
      </UiPaginationPrevious>
      <template v-for="(item, index) in items" :key="index">
        <UiPaginationItem
          v-if="item.type === 'page'"
          :value="item.value"
          :is-active="item.value === current"
          :aria-label="pageLabel(item.value)"
          class="w-auto min-w-9 px-2"
        >
          {{ item.value }}
        </UiPaginationItem>
        <UiPaginationEllipsis v-else :index="index">
          <MoreHorizontal class="size-4" />
          <span class="sr-only">{{ ellipsisLabel }}</span>
        </UiPaginationEllipsis>
      </template>
      <UiPaginationNext :aria-label="nextLabel">
        <span class="hidden sm:block">{{ nextLabel }}</span>
        <ChevronRight />
      </UiPaginationNext>
      <UiPaginationLast v-if="showEdges" :aria-label="lastLabel">
        <ChevronsRight />
      </UiPaginationLast>
    </UiPaginationContent>
  </UiPagination>
</template>
