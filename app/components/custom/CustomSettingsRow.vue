<!-- SPDX-License-Identifier: Apache-2.0 -->
<template>
  <div data-layout-settings-row class="flex min-h-11 items-center gap-3">
    <div data-layout-label class="min-w-0 flex-1 wrap-anywhere"><slot /></div>
    <div class="flex min-w-0 max-w-[60%] shrink-0 flex-wrap items-center justify-end gap-2">
      <slot name="control" />
    </div>
  </div>
</template>
