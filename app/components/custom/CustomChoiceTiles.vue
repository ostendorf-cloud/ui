<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
defineProps<{
  label: string
  choices: readonly { value: string; label: string; description?: string; disabled?: boolean }[]
  disabled?: boolean
}>()
const selected = defineModel<string>()
const name = useId()
</script>

<template>
  <fieldset class="min-w-0" :disabled="disabled">
    <legend class="mb-3 font-semibold">{{ label }}</legend>
    <div class="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
      <div
        v-for="choice in choices"
        :key="choice.value"
        class="min-w-0 rounded-lg border bg-card has-checked:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
      >
        <label
          class="flex min-w-0 cursor-pointer items-start gap-3 p-4 has-disabled:cursor-default"
        >
          <slot name="mark" :value="choice.value" />
          <span class="min-w-0 grow [overflow-wrap:anywhere]">
            <span class="block font-semibold">{{ choice.label }}</span>
            <span v-if="choice.description" class="block text-sm text-muted-foreground">{{
              choice.description
            }}</span>
          </span>
          <input
            v-model="selected"
            type="radio"
            :name="name"
            :value="choice.value"
            :disabled="choice.disabled"
            class="mt-1 shrink-0 accent-primary"
          />
        </label>
        <div v-if="$slots.actions" class="px-4 pb-4 empty:hidden">
          <slot name="actions" :value="choice.value" />
        </div>
      </div>
    </div>
  </fieldset>
</template>
