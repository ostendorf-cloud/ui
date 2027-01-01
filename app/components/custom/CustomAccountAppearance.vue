<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// The rows for language and appearance on the account page. Apps write these rows themselves, as
// plain flex rows or with CustomSettingsRow, with or without a gray tile of their own. The switches
// add the colored tile, and the styles below give every variant the same row.
import { accountAppearance } from '#ui/settings/panel'
provide(accountAppearance, true)
</script>

<template>
  <div class="account-appearance"><slot /></div>
</template>

<style scoped>
.account-appearance > :deep([data-layout-settings-row] + [data-layout-settings-row]) {
  border-top: 1px solid var(--border);
}
.account-appearance :deep([data-layout-settings-row]:has([data-layout-mark])),
.account-appearance
  :deep(
    :has(> :is([data-layout-mark], [data-account-language])):not(
      [data-layout-settings-row] *,
      [data-account-language]
    )
  ) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 0.625rem 0.75rem;
  padding-block: 0.625rem;
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.375rem;
  overflow-wrap: break-word;
}
.account-appearance :deep([data-layout-settings-row] > :has([data-layout-mark])),
.account-appearance :deep([data-layout-settings-row] :has(> [data-account-language])),
.account-appearance :deep([data-account-language]) {
  display: contents;
}
/* Some apps add a select arrow to each direct child of their control wrapper. */
.account-appearance :deep([data-account-language]::after) {
  content: none;
}
.account-appearance :deep([data-layout-mark]) {
  order: -1;
}
/* The label takes the free space and wraps its words before the control moves below it. */
.account-appearance :deep([data-layout-label]),
.account-appearance :deep([data-layout-mark] ~ div),
.account-appearance :deep(div:has(~ :is([data-layout-mark], [data-account-language]))) {
  flex: 1 1 0;
  min-width: min-content;
  overflow-wrap: inherit;
}
.account-appearance :deep([data-ui-account-part='language']),
.account-appearance :deep([data-ui-account-part='appearance'][role='group']) {
  flex: none;
  margin-left: auto;
}
.account-appearance :deep(.bg-muted.size-9) {
  display: none;
}
.account-appearance :deep(:is(div, p, span).font-medium) {
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
}
.account-appearance :deep(p.text-muted-foreground) {
  font-weight: 400;
}
@media (width >= 48rem) {
  .account-appearance :deep(button) {
    min-height: 0;
  }
}
</style>
