<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
const props = defineProps<{
  accountId: string
  identity: string
  pictureUrl?: string
  decorative?: boolean
}>()
const initials = computed(() => {
  const words = props.identity.trim().split(/\s+/u)
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  return (words.length > 1 ? [words[0]!, words.at(-1)!] : words)
    .map((word) => segmenter.segment(word).containing(0)?.segment ?? '')
    .join('')
    .toUpperCase()
})
const color = computed(() => {
  let hash = 0
  for (const char of props.accountId) hash = (Math.imul(hash, 31) + char.codePointAt(0)!) | 0
  return hash & 1 ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
})
const source = computed(() => {
  const url = props.pictureUrl
  if (!url) return undefined
  if (/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(url)) return url
  if (import.meta.client) {
    try {
      const parsed = new URL(url, location.origin)
      if (
        parsed.origin === location.origin &&
        ['http:', 'https:'].includes(parsed.protocol) &&
        !parsed.username &&
        !parsed.password
      )
        return parsed.href
    } catch {
      return undefined
    }
  }
  return undefined
})
</script>
<template>
  <UiAvatar
    :key="source"
    :role="decorative ? undefined : 'img'"
    :aria-hidden="decorative || undefined"
    :aria-label="decorative ? undefined : identity"
  >
    <UiAvatarImage v-if="source" :src="source" alt="" />
    <UiAvatarFallback :class="color">{{ initials }}</UiAvatarFallback>
  </UiAvatar>
</template>
