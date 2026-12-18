<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { computed } from 'vue'
import { injectQuestionnaireRootContext } from '#ui/components/ui/questionnaire/useQuestionnaire'

// The upstream progress holds the English text "Question 1 of 2" and a fixed accessible name.
const props = defineProps<{
  /** The accessible name of the progress, for example "Progress". */
  label: string
  /** Builds the text from the current and the total number, for example "Question 1 of 2". */
  format: (current: number, total: number) => string
}>()

const root = injectQuestionnaireRootContext()

const text = computed(() =>
  root.total.value ? props.format(root.current.value, root.total.value) : undefined,
)
</script>

<template>
  <UiQuestionnaireProgress :aria-label="label" :aria-valuetext="text">{{
    text
  }}</UiQuestionnaireProgress>
</template>
