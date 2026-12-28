<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { hasVersion, type AppVersion } from '#ui/app-version'
import { cn } from 'cn'
import {
  footerCopyright,
  footerLicenses,
  type FooterLicense,
  type FooterLocale,
} from '#ui/footer-license'

const props = withDefaults(
  defineProps<{
    product?: { name: string; line: string }
    locale: FooterLocale
    license: FooterLicense
    docsUrl?: string
    repositoryUrl?: string
    licenseUrl?: string
    version?: AppVersion
    imprintUrl?: string
    privacyUrl?: string
    termsUrl?: string
    docsLabel: string
    repositoryLabel: string
    imprintLabel: string
    privacyLabel: string
    termsLabel: string
    linksLabel: string
    legalLabel: string
    containerClass?: string
  }>(),
  {
    product: undefined,
    docsUrl: '',
    repositoryUrl: '',
    licenseUrl: '',
    version: undefined,
    imprintUrl: '',
    privacyUrl: '',
    termsUrl: '',
    containerClass: 'max-w-6xl',
  },
)

const copyright = footerCopyright(new Date().getFullYear())
const wording = computed(() => footerLicenses[props.license][props.locale])
const linkClass =
  'rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50'

// Empty lists keep their fragment markers when static-server removes the last item or group.
function navigation(label: string, links: [string, string][], version?: AppVersion) {
  const items = links.flatMap(([url, text], key) => (url ? [{ key, url, text }] : []))
  const showVersion = hasVersion(version)
  if (!items.length && !showVersion) return []
  const addresses = showVersion ? undefined : items.map((item) => item.url).join(' ')
  return [{ label, items, version, addresses }]
}
const sections = computed(() => ({
  project: navigation(props.linksLabel, [
    [props.docsUrl, props.docsLabel],
    [props.repositoryUrl, props.repositoryLabel],
  ]),
  legal: navigation(
    props.legalLabel,
    [
      [props.imprintUrl, props.imprintLabel],
      [props.privacyUrl, props.privacyLabel],
      [props.termsUrl, props.termsLabel],
    ],
    props.version,
  ),
}))
</script>

<template>
  <footer class="border-t px-4 py-10 sm:px-6">
    <div :class="cn('mx-auto flex w-full flex-col gap-3 text-sm wrap-anywhere', containerClass)">
      <div v-if="product">
        <p class="text-base font-medium">{{ product.name }}</p>
        <p class="text-muted-foreground">{{ product.line }}</p>
      </div>
      <template v-for="(groups, section) in sections" :key="section">
        <!-- Keep the plain name for prerendered pages where static-server removed the anchor. -->
        <p v-if="section === 'legal'" class="text-muted-foreground">
          {{ wording.prefix
          }}<a
            v-for="url in licenseUrl && wording.name ? [licenseUrl] : []"
            :key="url"
            :data-ss-any="url"
            :href="url"
            :class="cn(linkClass, 'peer text-foreground underline')"
            >{{ wording.name }}</a
          ><span v-if="wording.name" class="peer-[:any-link]:hidden">{{ wording.name }}</span
          >.
        </p>
        <nav
          v-for="(group, index) in groups"
          :key="index"
          :aria-label="group.label"
          :data-ss-any="group.addresses"
        >
          <ul class="flex flex-wrap items-center gap-x-6">
            <li v-for="item in group.items" :key="item.key" :data-ss-any="item.url">
              <a
                :href="item.url"
                :class="cn(linkClass, 'inline-flex min-h-11 items-center sm:min-h-6')"
                >{{ item.text }}</a
              >
            </li>
            <li v-if="hasVersion(group.version)" class="min-w-0">
              <CustomAppVersion :version="group.version" />
            </li>
          </ul>
        </nav>
      </template>
      <p class="text-muted-foreground" data-allow-mismatch="text">{{ copyright }}</p>
    </div>
  </footer>
</template>
