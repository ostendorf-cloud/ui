<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { KeyRound } from '@lucide/vue'
import appleBlack from '#ui/assets/providers/apple-Black.svg'
import appleWhite from '#ui/assets/providers/apple-White.svg'
import google from '#ui/assets/providers/google.svg'
import black from '#ui/assets/providers/github-Black.svg'
import white from '#ui/assets/providers/github-White.svg'
import microsoft from '#ui/assets/providers/microsoft.svg'
import keycloak from '#ui/assets/providers/keycloak.svg'
const props = defineProps<{ kind?: string }>()
// See the official branding pages in NOTICE. Images isolate SVG styles from the page CSP.
const apple = [appleBlack, appleWhite]
const logos = new Map([
  ['apple', apple],
  ['icloud', apple],
  ['google', [google]],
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
