<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { legalWords } from '#ui/legal/text'
import { isComplete, type Operator } from '#ui/operator'

// The frame of a legal page: the heading, the note that the German text is binding and the text. The
// page shows its text only when the required values of the operator are set. The note and the text
// are items of a list of one or none, and not elements with v-if, because static-server removes them
// when a value is missing. The words of the frame are content, in app/legal/text.ts.
const props = defineProps<{
  title: string
  /** The active language, for example de-DE. A code that starts with `de` shows German. */
  locale: string
  /** The operator. `null` while an app still loads it. */
  operator: Operator | null
  /** The sentence that shows when a required value is missing. */
  missingLabel: string
  /** The address of the German page. */
  germanTo: string
}>()

const german = computed(() => props.locale.startsWith('de'))
const words = computed(() => legalWords[german.value ? 'de-DE' : 'en-US'])

// One item when the page is complete. Its text is the value of data-ss-operator, so static-server
// removes the element when one of the five variables is empty.
const complete = computed(() => {
  const operator = props.operator
  if (!operator || !isComplete(operator)) return []
  const { name, street, postalCode, city, email } = operator
  return [[name, street, postalCode, city, email].join(' ')]
})

// The sentence comes after the mount, so it does not disturb hydration.
const mounted = ref(false)
onMounted(() => (mounted.value = true))
const missing = computed(
  () => mounted.value && props.operator !== null && !isComplete(props.operator),
)
</script>

<template>
  <div
    data-layout-reading
    class="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-12 wrap-anywhere sm:px-6"
  >
    <div class="flex flex-col gap-3">
      <p
        v-for="value in complete"
        :key="value"
        :data-ss-operator="value"
        class="text-sm font-medium text-muted-foreground"
      >
        {{ words.eyebrow }}
      </p>
      <h1
        class="text-[length:clamp(1.375rem,7vw,1.875rem)] leading-tight font-semibold tracking-tight sm:text-4xl"
      >
        {{ title }}
      </h1>
      <div v-for="value in complete" :key="value" :data-ss-operator="value">
        <p v-if="german" class="text-muted-foreground">{{ words.binding }}</p>
        <p v-else class="text-muted-foreground">
          {{ words.translation }}
          <NuxtLink
            :to="germanTo"
            class="rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            lang="de-DE"
            hreflang="de-DE"
          >
            {{ words.viewGerman }}
          </NuxtLink>
        </p>
      </div>
      <p v-if="missing">{{ missingLabel }}</p>
    </div>
    <div
      v-for="value in complete"
      :key="value"
      :data-ss-operator="value"
      class="flex flex-col gap-8"
    >
      <slot />
    </div>
  </div>
</template>
