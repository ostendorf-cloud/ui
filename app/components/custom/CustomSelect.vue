<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { CheckIcon, ChevronDownIcon } from '@lucide/vue'
import { ComboboxInput, ComboboxRoot } from 'reka-ui'

type SelectOption = {
  value: string
  label: string
  group?: string
  disabled?: boolean
}

const props = defineProps<{
  label: string
  options: readonly SelectOption[]
  searchLabel: string
  emptyText: string
  hint?: string
  error?: string
  disabled?: boolean
}>()
const model = defineModel<string>({ required: true })

const id = useId()
const searchInput = useTemplateRef<InstanceType<typeof ComboboxInput>>('searchInput')
const open = ref(false)
const query = ref('')
const searchable = computed(() => props.options.length > 10)
const describedBy = computed(
  () =>
    [props.hint && `${id}-hint`, props.error && `${id}-error`].filter(Boolean).join(' ') ||
    undefined,
)
const selected = computed(() => props.options.find((option) => option.value === model.value))

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

const sections = computed(() => {
  const sections: { key: string; label?: string; options: SelectOption[] }[] = []
  for (const option of props.options) {
    const label = option.group || undefined
    const last = sections.at(-1)
    if (last && last.label === label) last.options.push(option)
    else sections.push({ key: option.value, label, options: [option] })
  }
  return sections
})

const matches = computed(() => {
  const term = normalize(query.value.trim())
  if (!term) return sections.value
  return sections.value
    .map((section) => ({
      ...section,
      options: normalize(section.label ?? '').includes(term)
        ? section.options
        : section.options.filter((option) => normalize(option.label).includes(term)),
    }))
    .filter((section) => section.options.length > 0)
})

function setOpen(value: boolean) {
  open.value = value
  if (!value) query.value = ''
}

watch(
  open,
  (isOpen) => {
    const input = searchInput.value?.$el as HTMLInputElement | undefined
    // Select the restored label so typing starts a new query without a focus change.
    if (!isOpen && input && input.ownerDocument.activeElement === input) input.select()
  },
  { flush: 'post' },
)

watch([searchable, () => props.disabled], ([canSearch, disabled]) => {
  if (!canSearch || disabled) setOpen(false)
})

function select(option: SelectOption | null) {
  if (option && !option.disabled && !props.disabled) model.value = option.value
}

function selectInputText(event: FocusEvent) {
  if (!open.value) (event.target as HTMLInputElement).select()
}

function handleEnter(event: KeyboardEvent) {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  if (!open.value) (event.currentTarget as HTMLInputElement).click()
}
</script>

<template>
  <UiField :data-invalid="!!error">
    <UiFieldLabel :id="`${id}-label`" :for="id">{{ label }}</UiFieldLabel>

    <UiNativeSelect
      v-if="!searchable"
      :id="id"
      v-model="model"
      class="w-full text-foreground max-md:h-11"
      :disabled="disabled"
      :aria-invalid="!!error"
      :aria-describedby="describedBy"
    >
      <template v-for="section in sections" :key="section.key">
        <UiNativeSelectOptGroup v-if="section.label" :label="section.label">
          <UiNativeSelectOption
            v-for="option in section.options"
            :key="option.value"
            :value="option.value"
            :disabled="option.disabled"
          >
            {{ option.label }}
          </UiNativeSelectOption>
        </UiNativeSelectOptGroup>
        <template v-else>
          <UiNativeSelectOption
            v-for="option in section.options"
            :key="option.value"
            :value="option.value"
            :disabled="option.disabled"
          >
            {{ option.label }}
          </UiNativeSelectOption>
        </template>
      </template>
    </UiNativeSelect>

    <ComboboxRoot
      v-else
      :model-value="selected ?? null"
      :open="open"
      :disabled="disabled"
      by="value"
      open-on-click
      ignore-filter
      :reset-search-term-on-select="false"
      :reset-search-term-on-blur="false"
      @update:model-value="select"
      @update:open="setOpen"
    >
      <UiComboboxAnchor class="relative w-full">
        <ComboboxInput
          :id="id"
          ref="searchInput"
          :model-value="open ? query : (selected?.label ?? '')"
          :aria-invalid="!!error"
          :aria-describedby="describedBy"
          :placeholder="searchLabel"
          class="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 pe-9 text-base text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 aria-invalid:border-destructive md:h-9 md:text-sm"
          @update:model-value="query = $event"
          @focus="selectInputText"
          @keydown.enter="handleEnter"
        />
        <ChevronDownIcon
          aria-hidden="true"
          class="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </UiComboboxAnchor>

      <UiComboboxList
        :aria-labelledby="`${id}-label`"
        align="start"
        :collision-padding="8"
        class="max-h-[min(16rem,var(--reka-combobox-content-available-height,16rem))] w-(--reka-combobox-trigger-width) max-w-(--reka-combobox-content-available-width) overflow-y-auto overscroll-contain"
      >
        <UiComboboxGroup v-for="section in matches" :key="section.key" :heading="section.label">
          <UiComboboxItem
            v-for="option in section.options"
            :key="option.value"
            :value="option"
            :disabled="option.disabled"
            :text-value="option.label"
            class="min-h-11 wrap-anywhere md:min-h-8"
          >
            <span class="min-w-0">{{ option.label }}</span>
            <UiComboboxItemIndicator><CheckIcon aria-hidden="true" /></UiComboboxItemIndicator>
          </UiComboboxItem>
        </UiComboboxGroup>
        <p
          v-if="!matches.length"
          aria-hidden="true"
          class="px-3 py-2 text-sm text-muted-foreground"
        >
          {{ emptyText }}
        </p>
      </UiComboboxList>
      <p role="status" class="sr-only">{{ open && !matches.length ? emptyText : '' }}</p>
    </ComboboxRoot>

    <UiFieldDescription v-if="hint" :id="`${id}-hint`">{{ hint }}</UiFieldDescription>
    <UiFieldError v-if="error" :id="`${id}-error`" :errors="[error]" />
  </UiField>
</template>
