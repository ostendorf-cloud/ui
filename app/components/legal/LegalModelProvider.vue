<!-- Content, all rights reserved. See NOTICE. -->
<script setup lang="ts">
// The provider of the language model, named as the recipient when the deployment sets it. The
// German text is the binding one.
const props = defineProps<{
  locale: string
  /** The setting model_provider_name of the deployment. Empty leaves the paragraph out. */
  name: string
  /** The setting model_provider_country of the deployment. */
  country: string
  /** Country in the page language. Set at most one country per deployment. */
  localizedCountry: string
}>()

const words = computed(() =>
  props.locale.startsWith('de')
    ? { provider: 'Anbieter des Modells und damit Empfänger dieser Daten:', country: 'Land:' }
    : {
        provider: 'The provider of the model, and with that the recipient of this data:',
        country: 'Country:',
      },
)

// Both country markers exist at build time. Give static-server a separate guard for each.
const names = computed(() => (props.name ? [props.name] : []))
const countries = computed(() => (props.country ? [props.country] : []))
const localizedCountries = computed(() => (props.localizedCountry ? [props.localizedCountry] : []))
</script>

<template>
  <p v-for="value in names" :key="value" :data-ss-any="value" data-model-provider>
    {{ words.provider }} {{ value }}.<span v-for="item in countries" :key="item" :data-ss-any="item"
      >{{ ' ' }}{{ words.country }} {{ item }}.</span
    ><span v-for="local in localizedCountries" :key="local" :data-ss-any="local"
      >{{ ' ' }}{{ words.country }} {{ local }}.</span
    >
  </p>
</template>
