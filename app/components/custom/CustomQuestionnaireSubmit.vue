<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// The upstream button has a fixed English text. Other props pass through to it.
defineProps<{
  /** The text of the button, for example "Submit". */
  label: string
}>()
</script>

<template>
  <UiQuestionnaireSubmit>{{ label }}</UiQuestionnaireSubmit>
</template>
