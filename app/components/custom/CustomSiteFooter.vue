<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { hasVersion, type AppVersion } from '#ui/app-version'
import { cn } from 'cn'
import { SlotContent } from '#ui/slot-content'

// The footer of a site: the copyright line, the pages of the project and the legal pages. It holds no
// text. A link shows when its address is set. An address may be a placeholder of static-server, which
// removes the element when the variable is empty. No v-if here depends on an address because Vue
// would expect a comment where static-server leaves nothing. Each removable element is a list item,
// and the browser omits the item for an empty address.
// Render the slot function directly. When a slot holds only an empty list, <slot /> skips the
// fragment comments that static-server leaves behind when it removes the last link.
// Pass the function as a prop. With <component :is>, a new function for a dynamic slot would
// remount its contents on a parent update and lose focus and input values.
const props = withDefaults(
  defineProps<{
    /** The copyright line. The year of the browser may differ from the year of the build. */
    copyright: string
    repositoryUrl?: string
    docsUrl?: string
    version?: AppVersion
    imprintUrl?: string
    privacyUrl?: string
    repositoryLabel: string
    docsLabel: string
    imprintLabel: string
    privacyLabel: string
    /** The accessible name of the navigation with the pages of the project. */
    linksLabel: string
    /** The accessible name of the navigation with the legal pages. */
    legalLabel: string
    /** Own pages of the site, such as terms. */
    links?: { to: string; label: string }[]
    containerClass?: string
  }>(),
  {
    repositoryUrl: '',
    docsUrl: '',
    version: undefined,
    imprintUrl: '',
    privacyUrl: '',
    links: () => [],
    containerClass: 'max-w-6xl',
  },
)

interface Item {
  key: string
  address: string
  label: string
  own: boolean
}

const external = (key: string, address: string, label: string): Item[] =>
  address ? [{ key, address, label, own: false }] : []

// Only groups without a version depend on the addresses that static-server keeps.
const groups = computed(() =>
  [
    {
      key: 'links',
      label: props.linksLabel,
      items: [
        ...props.links.map((link) => ({
          key: `own:${link.to}`,
          address: link.to,
          label: link.label,
          own: true,
        })),
        ...external('repository', props.repositoryUrl, props.repositoryLabel),
        ...external('docs', props.docsUrl, props.docsLabel),
      ],
    },
    {
      key: 'legal',
      version: props.version,
      label: props.legalLabel,
      items: [
        ...external('imprint', props.imprintUrl, props.imprintLabel),
        ...external('privacy', props.privacyUrl, props.privacyLabel),
      ],
    },
  ]
    .filter((group) => group.items.length > 0 || hasVersion(group.version))
    .map((group) => ({
      ...group,
      addresses: hasVersion(group.version)
        ? undefined
        : group.items.map((item) => item.address).join(' '),
    })),
)

const linkClass =
  'rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50'
</script>

<template>
  <footer class="border-t px-4 py-10 sm:px-6">
    <div
      :class="
        cn(
          'mx-auto flex w-full flex-wrap items-start justify-between gap-6 wrap-anywhere',
          containerClass,
        )
      "
    >
      <div class="flex flex-col gap-3 text-sm text-muted-foreground">
        <div class="contents"><SlotContent :content="$slots.default" /></div>
        <p data-allow-mismatch="text">{{ copyright }}</p>
      </div>
      <div class="hidden min-w-0 flex-wrap items-start gap-x-6 gap-y-2 has-[nav]:flex text-sm">
        <nav
          v-for="group in groups"
          :key="group.key"
          class="min-w-0 max-w-full"
          :data-ss-any="group.addresses"
          :aria-label="group.label"
        >
          <ul class="flex flex-wrap items-center gap-x-6 gap-y-2">
            <li v-for="item in group.items" :key="item.key" :data-ss-any="item.address">
              <NuxtLink v-if="item.own" :to="item.address" :class="linkClass">
                {{ item.label }}
              </NuxtLink>
              <a v-else :href="item.address" :class="linkClass">{{ item.label }}</a>
            </li>
            <li v-if="hasVersion(group.version)" class="min-w-0">
              <CustomAppVersion :version="group.version" />
            </li>
          </ul>
        </nav>
      </div>
    </div>
  </footer>
</template>
