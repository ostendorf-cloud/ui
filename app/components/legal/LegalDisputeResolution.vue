<!-- Content, all rights reserved. See NOTICE. -->
<script setup lang="ts">
defineProps<{ locale: string }>()
</script>

<template>
  <div v-if="locale.startsWith('de')" lang="de-DE">
    <!-- legal-change: consumer-dispute-resolution -->
    <section id="consumer-dispute-resolution" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold wrap-anywhere">
        Verbraucherstreitbeilegung/Universalschlichtungsstelle
      </h2>
      <p>
        Wir sind weder verpflichtet noch bereit, an Streitbeilegungsverfahren vor einer
        Verbraucherschlichtungsstelle teilzunehmen.
      </p>
    </section>
  </div>
  <div v-else lang="en-US">
    <!-- legal-change: consumer-dispute-resolution -->
    <section id="consumer-dispute-resolution" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Consumer dispute resolution</h2>
      <p>
        We are neither obliged nor willing to take part in dispute resolution proceedings before a
        consumer arbitration board.
      </p>
    </section>
  </div>
</template>
