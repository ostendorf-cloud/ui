<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { CalendarDate, type DateValue } from '@internationalized/date'
import type { DateRange } from 'reka-ui'
import type { Ref } from 'vue'
import { Search } from '@lucide/vue'

const frameworks = ['Nuxt', 'Vue', 'Svelte', 'Astro']

const slider = ref([40])
const date = shallowRef<DateValue>(new CalendarDate(2026, 12, 17))
const range = ref({
  start: new CalendarDate(2026, 12, 14),
  end: new CalendarDate(2026, 12, 19),
}) as Ref<DateRange>
const tags = ref(['alpha', 'beta'])
const pin = ref<string[]>([])
const otp = ref('')
const comboOpen = ref(false)
const combo = ref<string>()
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Forms</h1>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Field, input, textarea and label</h2>
      <UiFieldSet class="max-w-md">
        <UiFieldLegend>Profile</UiFieldLegend>
        <UiFieldGroup>
          <UiField>
            <UiFieldLabel for="name">Name</UiFieldLabel>
            <UiInput id="name" placeholder="Ada Lovelace" />
            <UiFieldDescription>The name that others see.</UiFieldDescription>
          </UiField>
          <UiField data-invalid="true">
            <UiFieldLabel for="email">Email</UiFieldLabel>
            <UiInput id="email" aria-invalid="true" model-value="not an address" />
            <UiFieldError>Enter a valid address.</UiFieldError>
          </UiField>
          <UiField>
            <UiFieldLabel for="bio">Bio</UiFieldLabel>
            <UiTextarea id="bio" placeholder="A few words" />
          </UiField>
          <UiField>
            <UiFieldLabel for="locked">Locked</UiFieldLabel>
            <UiInput id="locked" disabled model-value="Read only value" />
          </UiField>
        </UiFieldGroup>
      </UiFieldSet>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Input group</h2>
      <UiInputGroup class="max-w-md">
        <UiInputGroupAddon><Search /></UiInputGroupAddon>
        <UiInputGroupInput placeholder="Search" aria-label="Search" />
        <UiInputGroupAddon align="inline-end">
          <UiInputGroupButton>Go</UiInputGroupButton>
        </UiInputGroupAddon>
      </UiInputGroup>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Checkbox, radio group and switch</h2>
      <div class="flex flex-wrap gap-12">
        <div class="space-y-3">
          <div class="flex items-center gap-2">
            <UiCheckbox id="c1" :default-value="true" />
            <UiLabel for="c1">Checked</UiLabel>
          </div>
          <div class="flex items-center gap-2">
            <UiCheckbox id="c2" />
            <UiLabel for="c2">Unchecked</UiLabel>
          </div>
          <div class="flex items-center gap-2">
            <UiCheckbox id="c3" disabled />
            <UiLabel for="c3">Disabled</UiLabel>
          </div>
        </div>
        <UiRadioGroup default-value="b" aria-label="Choice">
          <div v-for="v in ['a', 'b', 'c']" :key="v" class="flex items-center gap-2">
            <UiRadioGroupItem :id="`r-${v}`" :value="v" />
            <UiLabel :for="`r-${v}`">Option {{ v }}</UiLabel>
          </div>
        </UiRadioGroup>
        <div class="space-y-3">
          <div class="flex items-center gap-2">
            <UiSwitch id="s1" :default-value="true" />
            <UiLabel for="s1">On</UiLabel>
          </div>
          <div class="flex items-center gap-2">
            <UiSwitch id="s2" />
            <UiLabel for="s2">Off</UiLabel>
          </div>
          <div class="flex items-center gap-2">
            <UiSwitch id="s3" disabled />
            <UiLabel for="s3">Disabled</UiLabel>
          </div>
        </div>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Select and native select</h2>
      <div class="flex max-w-md flex-col gap-4">
        <UiSelect>
          <UiSelectTrigger class="w-full" aria-label="Framework">
            <UiSelectValue placeholder="Pick a framework" />
          </UiSelectTrigger>
          <UiSelectContent>
            <UiSelectGroup>
              <UiSelectLabel>Frameworks</UiSelectLabel>
              <UiSelectItem v-for="f in frameworks" :key="f" :value="f">{{ f }}</UiSelectItem>
            </UiSelectGroup>
          </UiSelectContent>
        </UiSelect>
        <UiNativeSelect aria-label="Framework, native">
          <UiNativeSelectOption v-for="f in frameworks" :key="f" :value="f">
            {{ f }}
          </UiNativeSelectOption>
        </UiNativeSelect>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Combobox</h2>
      <UiCombobox v-model="combo" v-model:open="comboOpen" by="label" class="max-w-md">
        <UiComboboxAnchor class="max-w-xs">
          <UiComboboxInput placeholder="Search a framework" />
        </UiComboboxAnchor>
        <UiComboboxList>
          <UiComboboxEmpty>Nothing found.</UiComboboxEmpty>
          <UiComboboxGroup>
            <UiComboboxItem v-for="f in frameworks" :key="f" :value="f">{{ f }}</UiComboboxItem>
          </UiComboboxGroup>
        </UiComboboxList>
      </UiCombobox>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Slider, number field and progress</h2>
      <div class="flex max-w-md flex-col gap-6">
        <UiSlider v-model="slider" :max="100" :step="1" aria-label="Volume" />
        <UiNumberField id="amount" :default-value="3" :min="0">
          <UiLabel for="amount">Amount</UiLabel>
          <UiNumberFieldContent>
            <UiNumberFieldDecrement />
            <UiNumberFieldInput />
            <UiNumberFieldIncrement />
          </UiNumberFieldContent>
        </UiNumberField>
        <UiProgress :model-value="slider[0]" aria-label="Progress" />
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Pin input, one-time code and tags</h2>
      <div class="flex max-w-md flex-col gap-6">
        <UiPinInput v-model="pin" placeholder="0">
          <UiPinInputGroup>
            <UiPinInputSlot v-for="(id, index) in 4" :key="id" :index="index" />
          </UiPinInputGroup>
        </UiPinInput>
        <UiInputOTP v-model="otp" :maxlength="6">
          <UiInputOTPGroup>
            <UiInputOTPSlot v-for="i in 3" :key="i" :index="i - 1" />
          </UiInputOTPGroup>
          <UiInputOTPSeparator />
          <UiInputOTPGroup>
            <UiInputOTPSlot v-for="i in 3" :key="i" :index="i + 2" />
          </UiInputOTPGroup>
        </UiInputOTP>
        <UiTagsInput v-model="tags">
          <UiTagsInputItem v-for="tag in tags" :key="tag" :value="tag">
            <UiTagsInputItemText />
            <UiTagsInputItemDelete />
          </UiTagsInputItem>
          <UiTagsInputInput placeholder="Add a tag" />
        </UiTagsInput>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Calendar and range calendar</h2>
      <div class="flex flex-wrap gap-8">
        <UiCalendar v-model="date" class="rounded-md border" />
        <UiRangeCalendar v-model="range" class="rounded-md border" />
      </div>
    </section>
  </div>
</template>
