<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import PageFrameExamples from '../PageFrameExamples.vue'
</script>

<template>
  <div class="grid items-start gap-6 lg:grid-cols-[11rem_minmax(0,1fr)]">
    <nav aria-label="Examples" class="rounded-lg border p-4">
      <ul class="flex flex-wrap gap-4 lg:flex-col">
        <li><a href="#overview" class="underline">Overview</a></li>
        <li><a href="#invoice" class="underline">Invoice</a></li>
        <li><a href="#notes" class="underline">Notes</a></li>
      </ul>
    </nav>
    <PageFrameExamples overview-heading="h1" />
  </div>
</template>
