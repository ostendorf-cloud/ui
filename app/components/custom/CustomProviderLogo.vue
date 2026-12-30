<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { KeyRound } from '@lucide/vue'
import light from '#ui/assets/providers/google-Light.png'
import dark from '#ui/assets/providers/google-Dark.png'
import black from '#ui/assets/providers/github-Black.svg'
import white from '#ui/assets/providers/github-White.svg'
import microsoft from '#ui/assets/providers/microsoft.svg'
import keycloak from '#ui/assets/providers/keycloak.svg'
const props = defineProps<{ kind?: string }>()
// See the official branding pages in NOTICE. Images isolate SVG styles from the page CSP.
// Apple's design resources do not grant redistribution rights.
const logos = new Map([
  ['google', [light, dark]],
  ['github', [black, white]],
  ['microsoft', [microsoft]],
  ['keycloak', [keycloak]],
])
const images = computed(() => logos.get(props.kind ?? ''))
</script>
<template>
  <template v-if="images">
    <img
      v-for="(src, i) in images"
      :key="src"
      :src="src"
      alt=""
      class="size-5 shrink-0"
      :class="i ? 'hidden dark:block' : images.length > 1 ? 'dark:hidden' : ''"
    />
  </template>
  <KeyRound v-else class="size-5" aria-hidden="true" />
</template>
