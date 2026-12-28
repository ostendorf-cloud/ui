<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { GitBranch } from '@lucide/vue'
import { preferredLocale } from '#ui/locale'

const config = useRuntimeConfig().public
const { locale, t, pathIn } = useSite()
const versionedFooter = computed(() => ({
  docsUrl: ownLinks.value.length ? 'https://example.com/guide' : '',
  version: {
    kind: 'release' as const,
    value: '0.4.0',
    label: 'Version 0.4.0',
    releaseNotesUrl: config.releaseNotesUrl,
  },
  imprintUrl: config.imprintUrl,
  privacyUrl: config.privacyUrl,
  repositoryLabel: t.value.repository,
  docsLabel: t.value.docs,
  imprintLabel: t.value.imprint,
  privacyLabel: t.value.privacy,
  linksLabel: t.value.links,
  legalLabel: t.value.legal,
}))
const late = ref(false)
const licenses = ['Apache-2.0', 'Elastic-2.0', 'reserved'] as const
const year = new Date().getFullYear()

// Let the browser check compare the bundled helper with the start page redirect.
const preferred = ref<string>()
onMounted(() => {
  preferred.value = preferredLocale(
    siteLocales.map(({ code }) => code),
    'de-DE',
  )
})

// An own link of the footer, on the start page only. There its navigation stays with every address
// empty, and on the other pages it goes.
const route = useRoute()
const router = useRouter()
const privacyUrl = computed(() =>
  /\/imprint\/?$/.test(route.path)
    ? router.resolve(`/${locale.value}/privacy`).href
    : config.privacyUrl,
)
const ownLinks = computed(() =>
  /^\/[^/]+\/?$/.test(route.path) ? [{ to: `/${locale.value}`, label: t.value.start }] : [],
)

// The slots of the header and the footer hold only this list, without an element around it. It is
// empty when the address is not set, and static-server removes the link from the built page.
// The label exists in both languages. Checking it makes the slots dynamic across language changes.
const slotLinks = computed(() => (config.repositoryUrl ? [config.repositoryUrl] : []))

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
        :docs-url="config.docsUrl"
        :docs-label="t.docs"
        :nav-label="t.pages"
        :links="[{ to: `/${locale}`, label: t.start }]"
        :locales="siteLocales"
        :language-label="t.language"
        :theme-label="t.theme"
        :light-label="t.light"
        :dark-label="t.dark"
        :system-label="t.system"
      >
        <template v-if="t.repository" #default>
          <a
            v-for="url in slotLinks"
            :key="url"
            data-slot-link
            :href="url"
            :aria-label="t.repository"
          >
            <GitBranch class="size-4 sm:hidden" aria-hidden="true" /><span class="max-sm:sr-only">{{
              t.repository
            }}</span>
          </a>
        </template>
        <template v-if="t.repository" #controls>
          <a
            v-for="url in slotLinks"
            :key="url"
            data-slot-link
            :href="url"
            :aria-label="t.repository"
          >
            <GitBranch class="size-4 sm:hidden" aria-hidden="true" /><span class="max-sm:sr-only">{{
              t.repository
            }}</span>
          </a>
        </template>
      </CustomSiteHeader>
      <main class="flex-1" :data-preferred-locale="preferred">
        <NuxtPage />
      </main>
      <CustomSiteFooter
        data-legacy
        container-class="w-[min(91%,80rem)]"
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
      >
        <template v-if="t.repository" #default>
          <a v-for="url in slotLinks" :key="url" data-slot-link :href="url">{{ t.repository }}</a>
        </template>
      </CustomSiteFooter>
      <CustomSiteFooter data-versioned v-bind="versionedFooter" copyright="© 2026 Example" />
      <CustomStructuredSiteFooter
        data-versioned
        v-bind="versionedFooter"
        :locale="locale === 'de-DE' ? 'de' : 'en'"
        license="reserved"
        :terms-label="t.terms"
      />
      <button type="button" data-late @click="late = !late">{{ t.terms }}</button>
      <CustomStructuredSiteFooter
        v-for="license in licenses"
        :key="license"
        :data-license="license"
        :license="license"
        :locale="locale === 'de-DE' ? 'de' : 'en'"
        :product="license === 'reserved' ? undefined : { name: t.home, line: t.line }"
        :repository-url="license === 'Apache-2.0' ? config.repositoryUrl : undefined"
        :docs-url="config.docsUrl"
        :license-url="config.licenseUrl"
        :imprint-url="config.imprintUrl"
        :privacy-url="privacyUrl"
        :terms-url="late ? 'https://example.com/late' : config.termsUrl"
        :terms-label="t.terms"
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
