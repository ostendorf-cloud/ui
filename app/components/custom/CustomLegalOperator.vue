<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { operatorWords } from '#ui/legal/text'
import type { Operator } from '#ui/operator'

// The operator in the imprint and in the section of the controller. An optional line is an item of a
// list of one or none with the value in data-ss-any: static-server removes it when the variable is
// empty, and the list of the browser is then empty as well. The words are content, in
// app/legal/text.ts.
const props = defineProps<{
  kind: 'imprint' | 'controller'
  /** The active language, for example de-DE. A code that starts with `de` shows German. */
  locale: string
  operator: Operator | null
}>()

const german = computed(() => props.locale.startsWith('de'))
const words = computed(() => operatorWords[german.value ? 'de-DE' : 'en-US'])

const line = (value: string | undefined): string[] => (value ? [value] : [])

// One item, or none while an app still loads the operator. The German text has no country.
const operators = computed(() => {
  const operator = props.operator
  if (!operator) return []
  return [
    {
      ...operator,
      countries: german.value ? [] : line(operator.country),
      phones: line(operator.phone),
      representatives: line(operator.representative),
      registers: line(operator.register),
      vatIds: line(operator.vatId),
      contentResponsibles: line(operator.contentResponsible),
      dataProtections: line(operator.dataProtection),
    },
  ]
})

const mail = 'text-primary underline underline-offset-4'
</script>

<template>
  <div v-for="o in operators" :key="o.name" class="flex flex-col gap-8">
    <template v-if="kind === 'imprint'">
      <section class="flex flex-col gap-3">
        <p>
          {{ o.name }}<br />{{ o.street }}<br />{{ o.postalCode }} {{ o.city
          }}<span v-for="country in o.countries" :key="country" :data-ss-any="country"
            >, {{ country }}</span
          >
        </p>
        <p v-for="value in o.representatives" :key="value" :data-ss-any="value">
          {{ words.representative }} {{ value }}
        </p>
      </section>
      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">{{ words.contact }}</h2>
        <p>
          <span v-for="value in o.phones" :key="value" :data-ss-any="value"
            >{{ words.phone }} {{ value }}<br /></span
          >{{ words.email }} <a :class="mail" :href="`mailto:${o.email}`">{{ o.email }}</a>
        </p>
      </section>
      <LegalDisputeResolution :locale="locale" />
      <section
        v-for="value in o.registers"
        :key="value"
        :data-ss-any="value"
        class="flex flex-col gap-3"
      >
        <h2 class="text-xl font-semibold">{{ words.register }}</h2>
        <p>{{ value }}</p>
      </section>
      <section
        v-for="value in o.vatIds"
        :key="value"
        :data-ss-any="value"
        class="flex flex-col gap-3"
      >
        <h2 class="text-xl font-semibold">{{ words.vat }}</h2>
        <p>{{ words.vatText }} {{ value }}</p>
      </section>
      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">{{ words.responsible }}</h2>
        <p>
          {{ o.name }}<br />{{ o.street }}<br />{{ o.postalCode }} {{ o.city
          }}<span v-for="country in o.countries" :key="country" :data-ss-any="country"
            >, {{ country }}</span
          >
        </p>
        <p v-for="value in o.contentResponsibles" :key="value" :data-ss-any="value">
          {{ words.responsibleName }} {{ value }}
        </p>
      </section>
    </template>
    <div v-else class="flex flex-col gap-3">
      <p>
        {{ o.name }}<br />{{ o.street }}<br />{{ o.postalCode }} {{ o.city
        }}<span v-for="country in o.countries" :key="country" :data-ss-any="country"
          >, {{ country }}</span
        >
      </p>
      <p>
        <span v-for="value in o.phones" :key="value" :data-ss-any="value"
          >{{ words.phone }} {{ value }}<br /></span
        >{{ words.email }} <a :class="mail" :href="`mailto:${o.email}`">{{ o.email }}</a>
      </p>
      <p v-for="value in o.dataProtections" :key="value" :data-ss-any="value">
        {{ words.dataProtection }} {{ value }}
      </p>
    </div>
  </div>
</template>
