<!-- Content, all rights reserved. See NOTICE. -->
<script setup lang="ts">
// Name the provider as the recipient by default or identify it only for the shared model.
// The German text is binding.
const props = defineProps<{
  locale: string
  sharedModel?: boolean
  /** The setting model_provider_name of the deployment. Empty leaves the paragraph out. */
  name: string
  /** The setting model_provider_country of the deployment. */
  country: string
  /** Country in the page language. Set at most one country per deployment. */
  localizedCountry: string
}>()

const words = computed(() =>
  props.locale.startsWith('de')
    ? {
        // legal-change: shared-model-provider
        provider: props.sharedModel
          ? 'Anbieter des gemeinsamen Modells:'
          : 'Anbieter des Modells und damit Empfänger dieser Daten:',
        country: 'Land:',
      }
    : {
        // legal-change: shared-model-provider
        provider: props.sharedModel
          ? 'Shared model provider:'
          : 'The provider of the model, and with that the recipient of this data:',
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
