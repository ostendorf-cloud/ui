<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { preferredLocale } from '#ui/locale'
const german = preferredLocale(['en-US', 'de-DE'], 'en-US') === 'de-DE'
function respond(approved: boolean) {
  if (!approved) sessionStorage.setItem('demo-refused', 'yes')
  location.replace('/provider-return')
}
</script>
<template>
  <div class="grid max-w-sm gap-4">
    <h1>Example ID</h1>
    <p>{{ german ? 'E-Mail-Adresse mit der Demo teilen?' : 'Share your email with the demo?' }}</p>
    <UiButton variant="outline" @click="respond(false)">{{
      german ? 'Ablehnen' : 'Decline'
    }}</UiButton>
    <UiButton @click="respond(true)">{{ german ? 'Zustimmen' : 'Approve' }}</UiButton>
  </div>
</template>
