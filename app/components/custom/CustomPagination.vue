<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { ChevronLeft, ChevronRight, MoreHorizontal } from '@lucide/vue'

// The upstream pagination parts carry fixed English words for previous, next and more pages.
// This component composes them with the words from props.
const props = withDefaults(
  defineProps<{
    /** Number of items in total. */
    total: number
    /** Number of items on one page. */
    itemsPerPage: number
    /** The text of the previous button. */
    previousLabel: string
    /** The text of the next button. */
    nextLabel: string
    /** The hidden text of the ellipsis between page numbers. */
    ellipsisLabel: string
    siblingCount?: number
    class?: HTMLAttributes['class']
  }>(),
  { siblingCount: 1, class: undefined },
)

const page = defineModel<number>('page', { default: 1 })
</script>

<template>
  <UiPagination
    v-slot="{ page: current }"
    v-model:page="page"
    :total="total"
    :items-per-page="itemsPerPage"
    :sibling-count="siblingCount"
    :class="props.class"
  >
    <UiPaginationContent v-slot="{ items }">
      <UiPaginationPrevious>
        <ChevronLeft />
        <span class="hidden sm:block">{{ previousLabel }}</span>
      </UiPaginationPrevious>
      <template v-for="(item, index) in items" :key="index">
        <UiPaginationItem
          v-if="item.type === 'page'"
          :value="item.value"
          :is-active="item.value === current"
        >
          {{ item.value }}
        </UiPaginationItem>
        <UiPaginationEllipsis v-else :index="index">
          <MoreHorizontal class="size-4" />
          <span class="sr-only">{{ ellipsisLabel }}</span>
        </UiPaginationEllipsis>
      </template>
      <UiPaginationNext>
        <span class="hidden sm:block">{{ nextLabel }}</span>
        <ChevronRight />
      </UiPaginationNext>
    </UiPaginationContent>
  </UiPagination>
</template>
