<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
const config = useRuntimeConfig().public
const { locale, t, pathIn } = useSite()
const year = new Date().getFullYear()

// An own link of the footer, on the start page only. There its navigation stays with every address
// empty, and on the other pages it goes.
const route = useRoute()
const ownLinks = computed(() =>
  /^\/[^/]+\/?$/.test(route.path) ? [{ to: `/${locale.value}`, label: t.value.start }] : [],
)

useHead({ htmlAttrs: { lang: locale }, title: 'Example site' })

const choice = computed({
  get: () => locale.value as string,
  set: (code: string) => void navigateTo(pathIn(code)),
})
</script>

<template>
  <UiTooltipProvider>
    <div class="flex min-h-screen flex-col">
      <CustomSiteHeader
        v-model="choice"
        :home-to="`/${locale}`"
        :home-label="t.home"
        :nav-label="t.pages"
        :links="[{ to: `/${locale}`, label: t.start }]"
        :locales="siteLocales"
        :language-label="t.language"
        :theme-label="t.theme"
        :light-label="t.light"
        :dark-label="t.dark"
        :system-label="t.system"
      />
      <main class="flex-1">
        <NuxtPage />
      </main>
      <CustomSiteFooter
        :links="ownLinks"
        :copyright="`© ${year} Example`"
        :repository-url="config.repositoryUrl"
        :docs-url="config.docsUrl"
        :imprint-url="config.imprintUrl"
        :privacy-url="config.privacyUrl"
        :repository-label="t.repository"
        :docs-label="t.docs"
        :imprint-label="t.imprint"
        :privacy-label="t.privacy"
        :links-label="t.links"
        :legal-label="t.legal"
      />
    </div>
  </UiTooltipProvider>
</template>
