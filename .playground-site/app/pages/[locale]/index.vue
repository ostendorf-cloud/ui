<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
const { t } = useSite()
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-12">
    <h1 class="text-3xl font-semibold">{{ t.home }}</h1>
    <CustomExpandablePicture
      preview-src="/footer-light-preview.png"
      preview-dark-src="/footer-dark-preview.png"
      full-src="/footer-light-full.png"
      full-dark-src="/footer-dark-full.png"
      :width="990"
      :height="133"
      :alt="t.picture"
      :open-label="t.enlarge"
      :close-label="t.closePicture"
    />
  </div>
</template>
