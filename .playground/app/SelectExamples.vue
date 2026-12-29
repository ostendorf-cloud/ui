<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
const categories = [
  { value: '', label: 'No category', german: 'Keine Kategorie' },
  { value: 'groceries', label: 'Groceries', german: 'Lebensmittel' },
  { value: 'rent', label: 'Rent', german: 'Miete' },
  { value: 'electricity', label: 'Electricity', german: 'Strom' },
  { value: 'heating', label: 'Heating', german: 'Heizung' },
  { value: 'internet', label: 'Internet', german: 'Internet' },
  { value: 'insurance', label: 'Insurance', german: 'Versicherung' },
  { value: 'clothing', label: 'Clothing', german: 'Kleidung' },
  { value: 'gifts', label: 'Gifts', german: 'Geschenke' },
  { value: 'transit', label: 'Public transit', german: 'Nahverkehr', mobility: true },
  { value: 'parking', label: 'Parking', german: 'Parken', mobility: true, disabled: true },
  { value: 'bike', label: 'Bicycle', german: 'Fahrrad', mobility: true },
]
const englishOptions = categories.map((option) => ({
  value: option.value,
  label: option.label,
  group: option.mobility ? 'Mobility' : undefined,
  disabled: option.disabled,
}))
const germanOptions = categories
  .filter(({ value }) => value !== 'gifts')
  .map((option) => ({
    value: option.value,
    label: option.german,
    group: option.mobility ? 'Mobilität' : undefined,
    disabled: option.disabled,
  }))
const native = ref('transit')
const englishCategory = ref('transit')
const category = ref('transit')
const disabled = ref('bike')
</script>

<template>
  <section class="grid max-w-xl gap-4" aria-labelledby="select-examples">
    <h2 id="select-examples" class="text-lg font-medium">Select</h2>
    <CustomSelect
      v-model="native"
      :options="englishOptions.slice(0, 10)"
      label="Category"
      hint="Choose what the expense was for."
      search-label="Search categories"
      empty-text="No categories found."
    />
    <CustomSelect
      v-model="englishCategory"
      :options="englishOptions"
      label="Expense category"
      hint="Choose what the expense was for."
      error="Check the selected category."
      search-label="Search categories"
      empty-text="No categories found."
    />
    <CustomSelect
      v-model="category"
      lang="de-DE"
      :options="germanOptions"
      label="Ausgabenkategorie"
      hint="Wofür hast du das Geld ausgegeben?"
      error="Prüfe die gewählte Kategorie."
      search-label="Kategorien suchen"
      empty-text="Keine Kategorien gefunden."
    />
    <CustomSelect
      v-model="disabled"
      :options="englishOptions"
      label="Locked category"
      search-label="Search categories"
      empty-text="No categories found."
      disabled
    />
  </section>
</template>
