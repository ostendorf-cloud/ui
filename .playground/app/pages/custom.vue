<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { menuLabels } from '../menu'
import PageFrameExamples from '../PageFrameExamples.vue'
import SelectExamples from '../SelectExamples.vue'

import { settingsLabels } from '#ui/settings'
import { GitBranch } from '@lucide/vue'
import DemoAiSettings from '../ai-settings/DemoAiSettings.vue'
import DemoAccounts from '../accounts/DemoAccounts.vue'
import IdentityConfirmationExamples from '../accounts/IdentityConfirmationExamples.vue'
const signedOut = ref(false)

const locale = ref('de-DE')
const locales = [
  { code: 'en-US', name: 'English' },
  { code: 'de-DE', name: 'Deutsch' },
]
const providers = [
  'google',
  'microsoft',
  'github',
  'keycloak',
  'apple',
  'oidc',
  'other',
  undefined,
].map((kind, i) => ({
  kind,
  name: kind ?? 'Example provider with a very long name to wrap across lines',
  id: String(i),
}))
const page = ref(3)
const largePage = ref(500_000_000)
const submittedSignIn = ref(0)
const signInChoice = ref('')
const commandOpen = ref(false)
const footerLinks = {
  repositoryUrl: 'https://example.com/repository',
  docsUrl: 'https://example.com/docs',
  imprintUrl: 'https://example.com/imprint',
  privacyUrl: 'https://example.com/privacy',
}
const headerExamples: { name: string; docsUrl?: string; docsLabel?: string }[] = [
  {
    name: 'Example Project Management Suite',
    docsUrl: footerLinks.docsUrl,
    docsLabel: 'Documentation',
  },
  { name: 'URL only', docsUrl: footerLinks.docsUrl },
  { name: 'Label only', docsLabel: 'Documentation' },
]
const footerLabels = {
  repositoryLabel: 'Source code',
  docsLabel: 'Documentation',
  imprintLabel: 'Imprint',
  privacyLabel: 'Privacy',
  linksLabel: 'Project',
  legalLabel: 'Legal',
}
const release = {
  kind: 'release',
  value: '0.4.0',
  label: 'Version 0.4.0',
  releaseNotesUrl: '#release-notes',
} as const
const builds = ['dev', 'v0.4.0', 'abcdef0123456789abcdef0123456789abcdef01']
const examples = [
  {
    locale: 'de',
    product: { name: 'Beispiel', line: 'Rechnungen schreiben' },
    labels: {
      docsLabel: 'Dokumentation',
      repositoryLabel: 'Quellcode',
      imprintLabel: 'Impressum',
      privacyLabel: 'Datenschutz',
      termsLabel: 'Nutzungsbedingungen',
      linksLabel: 'Projekt',
      legalLabel: 'Rechtliches',
    },
  },
  {
    locale: 'en',
    product: { name: 'Example', line: 'Write invoices' },
    labels: { ...footerLabels, termsLabel: 'Terms' },
  },
] as const
const operator = {
  name: 'Erika Beispiel',
  street: 'Beispielweg 1',
  postalCode: '12345',
  city: 'Beispielstadt',
  email: 'erika@example.com',
  phone: '+49 30 000000',
  register: 'HRB 0000 Beispielstadt',
}
const messages = ['One', 'Two', 'Three']
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Custom components</h1>
    <NuxtLink to="/page-frames" class="underline">Page frames with a sidebar</NuxtLink>
    <PageFrameExamples overview-heading="h2" />
    <CustomPageFrame kind="split">
      <template #header><h2 class="text-xl font-semibold">Invoice draft</h2></template>
      <UiCard class="px-6">
        <label class="grid max-w-md gap-2">Draft reference <UiInput value="INV-009" /></label>
      </UiCard>
    </CustomPageFrame>
    <CustomPageFrame kind="settings">
      <template #header><h2 class="text-xl font-semibold">Workspace settings</h2></template>
      <template #aside>
        <nav aria-label="Workspace settings">
          <a href="#workspace-preferences" class="underline">Preferences</a>
        </nav>
      </template>
      <UiCard id="workspace-preferences" class="px-6">
        <label class="grid max-w-md gap-2"
          >Workspace name <UiInput value="Example workspace"
        /></label>
      </UiCard>
    </CustomPageFrame>
    <CustomPageFrame kind="settings">
      <template #header><h2 class="text-xl font-semibold">Personal settings</h2></template>
      <UiCard class="px-6">
        <label class="grid max-w-md gap-2">Preferred name <UiInput value="Robin Example" /></label>
      </UiCard>
    </CustomPageFrame>
    <SelectExamples />
    <CustomSettingsAccount
      data-layout-example
      class="max-w-xl"
      :labels="settingsLabels['en-US']"
      display-name="Robin Example"
      email="robin@example.com"
      ><NuxtLink class="underline" to="/settings">Explore settings</NuxtLink></CustomSettingsAccount
    >
    <NuxtLink to="/sign-in" class="underline">Standalone sign-in</NuxtLink>
    <div data-layout-example class="max-w-xl"><DemoAccounts /></div>
    <IdentityConfirmationExamples />
    <div class="grid min-w-0 gap-2">
      <CustomAvatar account-id="one" identity="李 明" picture-url="data:image/jpeg;base64,AAAA" />
      <CustomAvatar account-id="two" identity="Élodie" />
      <div class="flex items-center gap-2">
        <CustomAvatar account-id="three" identity="أمل محمد" decorative /><span class="break-all"
          >أمل محمد · {{ 'Longname'.repeat(10) }}</span
        >
      </div>
    </div>
    <NuxtLink to="/app-parts" class="underline">App layout components</NuxtLink>
    <DemoAiSettings />
    <p class="max-w-prose text-muted-foreground">
      Own components of the library. None holds a text of its own: every label is a prop. The
      playground passes English words, an app passes the message of its active language.
    </p>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Theme switch</h2>
      <CustomThemeSwitch
        label="Theme"
        light-label="Light"
        dark-label="Dark"
        system-label="System"
      />
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Language switch</h2>
      <div data-layout-example class="flex flex-wrap items-center gap-4">
        <CustomLanguageSwitch v-model="locale" label="Language" :locales="locales" />
        <span class="text-sm text-muted-foreground">Chosen: {{ locale }}</span>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Header controls</h2>
      <CustomHeaderControls
        v-model="locale"
        data-layout-example
        :locales="locales"
        language-label="Language"
        theme-label="Theme"
        light-label="Light"
        dark-label="Dark"
        system-label="System"
      />
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Site header</h2>
      <div class="rounded-md border">
        <CustomSiteHeader
          v-model="locale"
          data-layout-example
          home-to="/custom"
          home-label="Example"
          nav-label="Pages"
          :links="[{ to: '/legal', label: 'Legal' }]"
          :locales="locales"
          language-label="Language"
          theme-label="Theme"
          light-label="Light"
          dark-label="Dark"
          system-label="System"
        >
          <span class="text-sm text-muted-foreground">Own content</span>
        </CustomSiteHeader>
      </div>
      <div v-for="example in headerExamples" :key="example.name" class="rounded-md border">
        <CustomSiteHeader
          v-model="locale"
          data-layout-example
          home-to="/custom"
          :home-label="example.name"
          :docs-url="example.docsUrl"
          :docs-label="example.docsLabel"
          nav-label="Pages"
          :links="[{ to: '/legal', label: 'Legal' }]"
          :locales="locales"
          language-label="Language"
          theme-label="Theme"
          light-label="Light"
          dark-label="Dark"
          system-label="System"
        >
          <template #controls>
            <a
              :href="footerLinks.repositoryUrl"
              aria-label="Repository"
              title="Repository"
              class="grid size-6 place-items-center rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
            >
              <GitBranch class="size-4" aria-hidden="true" />
            </a>
            <UiButton as-child size="sm"><a href="https://example.com/app">App</a></UiButton>
          </template>
        </CustomSiteHeader>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Expandable pictures</h2>
      <div class="grid gap-6 md:grid-cols-2">
        <UiCard class="p-6">
          <UiCardTitle>Site footer in the active theme</UiCardTitle>
          <CustomExpandablePicture
            preview-src="/footer-light-preview.png"
            preview-dark-src="/footer-dark-preview.png"
            full-src="/footer-light-full.png"
            full-dark-src="/footer-dark-full.png"
            :width="990"
            :height="133"
            alt="Project and legal links beside the copyright block"
            open-label="Enlarge site footer"
            close-label="Close site footer"
          />
        </UiCard>
        <UiCard class="p-6">
          <UiCardTitle>Tablet footer in both themes</UiCardTitle>
          <CustomExpandablePicture
            preview-src="footer-default-preview.png"
            full-src="footer-default-full.png"
            :width="734"
            :height="177"
            alt="Project and legal links below the copyright block"
            open-label="Enlarge tablet footer"
            close-label="Close tablet footer"
          />
        </UiCard>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Site footer</h2>
      <div class="rounded-md border">
        <CustomSiteFooter
          v-bind="{ ...footerLabels, ...footerLinks }"
          copyright="© 2026 Example"
          :version="release"
          container-class="w-[min(91%,80rem)]"
          :links="[{ to: '/legal', label: 'Terms' }]"
        >
          <p>Own content</p>
        </CustomSiteFooter>
        <CustomSiteFooter
          data-blank
          v-bind="footerLabels"
          copyright="© 2026 Example"
          :version="{ kind: 'build', value: '  ', label: 'Build' }"
        />
        <CustomSiteFooter
          v-bind="footerLabels"
          :docs-url="footerLinks.docsUrl"
          copyright="© 2026 Example"
        />
        <CustomSiteFooter v-bind="footerLabels" :version="release" copyright="© 2026 Example" />
        <CustomSiteFooter v-bind="footerLabels" copyright="© 2026 Example" />
      </div>
    </section>

    <div id="user-demo" class="max-w-xs">
      <UiSidebarProvider data-layout-example class="min-h-0"
        ><CustomUserMenu
          v-model="locale"
          name="Example Reader with a very long display name"
          :labels="menuLabels"
          :locales="locales"
          account-id="reader"
          settings-to="/settings"
          @sign-out="signedOut = true"
          ><UiDropdownMenuItem>Extra</UiDropdownMenuItem></CustomUserMenu
        ></UiSidebarProvider
      >
      <div data-layout-example>
        <CustomUserMenu
          v-model="locale"
          variant="button"
          :picture-url="$config.app.baseURL + 'avatar.svg'"
          name="Reader"
          :labels="menuLabels"
          :locales="locales.slice(1)"
          account-id="two"
          @sign-out="signedOut = true"
        />
      </div>
      <span v-if="signedOut">Signed out</span>
      <form aria-label="Sign-in example" @submit.prevent="submittedSignIn++">
        <CustomSignInButtons
          v-for="disabled in [false, true]"
          :key="String(disabled)"
          :disabled="disabled"
          :providers="providers"
          label="Continue with {provider}"
          passkey-label="Continue with passkey"
          @choose="signInChoice = $event"
          @passkey="signInChoice = 'passkey'"
        />
        <output>{{ signInChoice }} / {{ submittedSignIn }}</output>
      </form>
    </div>
    <section class="space-y-4">
      <h2 class="text-lg font-medium">Structured site footer</h2>
      <div
        v-for="example in examples"
        :key="example.locale"
        :lang="example.locale === 'de' ? 'de-DE' : 'en-US'"
        data-versions
        class="rounded-md border"
      >
        <CustomStructuredSiteFooter
          v-bind="{ ...example.labels, ...footerLinks }"
          :product="example.product"
          :locale="example.locale"
          license="Apache-2.0"
          license-url="https://example.com/license"
          :version="release"
          terms-url="/legal"
        />
        <CustomStructuredSiteFooter
          v-bind="example.labels"
          :product="example.product"
          :locale="example.locale"
          :version="{
            kind: 'release',
            value: 'v0.4.0',
            label: 'Version 0.4.0',
            releaseNotesUrl: ' ',
          }"
          license="Elastic-2.0"
          :docs-url="footerLinks.docsUrl"
        />
        <CustomStructuredSiteFooter
          v-bind="example.labels"
          :locale="example.locale"
          license="reserved"
          :version="{ kind: 'release', value: ' ', label: 'Version' }"
          :privacy-url="footerLinks.privacyUrl"
        />
        <CustomStructuredSiteFooter
          v-bind="example.labels"
          :locale="example.locale"
          license="reserved"
        />
        <CustomStructuredSiteFooter
          v-bind="example.labels"
          :locale="example.locale"
          license="reserved"
          :version="{ kind: 'build', value: '2026.1', label: 'Build' }"
        />
      </div>
    </section>

    <section class="space-y-4" data-builds>
      <h2 class="text-lg font-medium">Signed-in legal links</h2>
      <div v-for="build in builds" :key="build" class="flex flex-wrap gap-3 text-sm">
        <a :href="footerLinks.imprintUrl">Imprint</a>
        <a :href="footerLinks.privacyUrl">Privacy</a>
        <CustomAppVersion :version="{ kind: 'build', value: build, label: `Build ${build}` }" />
      </div>
      <p id="release-notes">Release notes for v0.4.0</p>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Legal operator, in the imprint and as controller</h2>
      <p class="text-muted-foreground">
        The page <NuxtLink to="/legal" class="underline">Legal</NuxtLink> shows the whole frame,
        with a complete operator and with a missing value.
      </p>
      <div class="grid gap-8 sm:grid-cols-2">
        <CustomLegalOperator kind="imprint" :locale="locale" :operator="operator" />
        <CustomLegalOperator kind="controller" :locale="locale" :operator="operator" />
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Locale flag</h2>
      <div class="flex flex-wrap items-center gap-4">
        <CustomLocaleFlag code="de-DE" />
        <CustomLocaleFlag code="en-US" />
        <CustomLocaleFlag code="xx-XX" />
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Spinner</h2>
      <CustomSpinner label="Loading" />
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Breadcrumb</h2>
      <CustomBreadcrumb label="Breadcrumb">
        <UiBreadcrumbList>
          <UiBreadcrumbItem
            ><UiBreadcrumbLink href="#">Projects</UiBreadcrumbLink></UiBreadcrumbItem
          >
          <UiBreadcrumbSeparator />
          <UiBreadcrumbItem><UiBreadcrumbPage>Tasks</UiBreadcrumbPage></UiBreadcrumbItem>
        </UiBreadcrumbList>
      </CustomBreadcrumb>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Pagination</h2>
      <CustomPagination
        v-model:page="page"
        :total="120"
        :items-per-page="10"
        show-edges
        label="Pagination"
        :page-label="(n: number) => `Page ${n}`"
        previous-label="Previous"
        next-label="Next"
        first-label="First page"
        last-label="Last page"
        ellipsis-label="More pages"
      />
      <CustomPagination
        v-model:page="largePage"
        :total="1_000_000_000"
        :items-per-page="1"
        show-edges
        label="Seitennavigation"
        :page-label="(n: number) => `Seite ${n}`"
        previous-label="Zurück"
        next-label="Weiter"
        first-label="Erste Seite"
        last-label="Letzte Seite"
        ellipsis-label="Weitere Seiten"
      />
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Dialog, scrolling dialog, sheet and command dialog</h2>
      <div class="flex flex-wrap gap-3">
        <UiDialog>
          <UiDialogTrigger as-child><UiButton variant="outline">Dialog</UiButton></UiDialogTrigger>
          <CustomDialogContent close-label="Close">
            <UiDialogHeader>
              <UiDialogTitle>Edit name</UiDialogTitle>
              <UiDialogDescription>
                The name is shown to everyone in the project.
              </UiDialogDescription>
            </UiDialogHeader>
            <CustomDialogFooter close-label="Cancel">
              <UiButton>Save</UiButton>
            </CustomDialogFooter>
          </CustomDialogContent>
        </UiDialog>

        <UiDialog>
          <UiDialogTrigger as-child>
            <UiButton variant="outline">Scrolling dialog</UiButton>
          </UiDialogTrigger>
          <CustomDialogScrollContent close-label="Close">
            <UiDialogHeader>
              <UiDialogTitle>Terms</UiDialogTitle>
              <UiDialogDescription>A long text scrolls with the page.</UiDialogDescription>
            </UiDialogHeader>
            <p v-for="n in 12" :key="n" class="text-sm">Paragraph {{ n }}</p>
          </CustomDialogScrollContent>
        </UiDialog>

        <UiSheet>
          <UiSheetTrigger as-child><UiButton variant="outline">Sheet</UiButton></UiSheetTrigger>
          <CustomSheetContent close-label="Close">
            <UiSheetHeader>
              <UiSheetTitle>Filters</UiSheetTitle>
              <UiSheetDescription>Narrow the list.</UiSheetDescription>
            </UiSheetHeader>
          </CustomSheetContent>
        </UiSheet>

        <UiButton variant="outline" @click="commandOpen = true">Command dialog</UiButton>
        <CustomCommandDialog
          v-model:open="commandOpen"
          title="Command palette"
          description="Search for a command."
          close-label="Close"
        >
          <UiCommandInput placeholder="Type a command" />
          <UiCommandList>
            <UiCommandEmpty>Nothing found.</UiCommandEmpty>
            <UiCommandGroup heading="Actions">
              <UiCommandItem value="new">New task</UiCommandItem>
            </UiCommandGroup>
          </UiCommandList>
        </CustomCommandDialog>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Carousel</h2>
      <CustomCarousel role-description="gallery" class="mx-12 max-w-xs">
        <UiCarouselContent>
          <CustomCarouselItem v-for="n in 3" :key="n" role-description="picture">
            <div class="flex h-24 items-center justify-center rounded-md border tabular-nums">
              {{ n }}
            </div>
          </CustomCarouselItem>
        </UiCarouselContent>
        <CustomCarouselPrevious label="Previous slide" />
        <CustomCarouselNext label="Next slide" />
      </CustomCarousel>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Message scroller</h2>
      <div class="h-40 max-w-sm rounded-md border">
        <UiMessageScrollerProvider auto-scroll default-scroll-position="last-anchor">
          <UiMessageScroller>
            <CustomMessageScrollerViewport label="Message list">
              <UiMessageScrollerContent class="gap-2 p-3">
                <UiMessageScrollerItem v-for="m in messages" :key="m" :message-id="m">
                  <p class="text-sm">{{ m }}</p>
                </UiMessageScrollerItem>
              </UiMessageScrollerContent>
            </CustomMessageScrollerViewport>
            <CustomMessageScrollerButton direction="end" label="Scroll to the end" />
          </UiMessageScroller>
        </UiMessageScrollerProvider>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Questionnaire navigation</h2>
      <UiQuestionnaire
        class="max-w-lg"
        :items="[
          { name: 'a', required: false },
          { name: 'b', required: false },
        ]"
      >
        <CustomQuestionnaireProgress
          label="Progress"
          :format="(current: number, total: number) => `Question ${current} of ${total}`"
        />
        <UiQuestionnaireItem name="a">
          <UiQuestionnaireTitle>First question</UiQuestionnaireTitle>
        </UiQuestionnaireItem>
        <UiQuestionnaireItem name="b">
          <UiQuestionnaireTitle>Second question</UiQuestionnaireTitle>
        </UiQuestionnaireItem>
        <UiQuestionnaireActions>
          <CustomQuestionnairePrevious label="Previous" />
          <CustomQuestionnaireSkip label="Skip" />
          <CustomQuestionnaireNext label="Next" />
          <CustomQuestionnaireSubmit label="Submit" />
        </UiQuestionnaireActions>
      </UiQuestionnaire>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Severity badge</h2>
      <div class="flex flex-wrap gap-2">
        <CustomSeverityBadge severity="critical">Critical</CustomSeverityBadge>
        <CustomSeverityBadge severity="high">High</CustomSeverityBadge>
        <CustomSeverityBadge severity="medium">Medium</CustomSeverityBadge>
        <CustomSeverityBadge severity="low">Low</CustomSeverityBadge>
        <CustomSeverityBadge severity="none">None</CustomSeverityBadge>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Sidebar trigger and rail</h2>
      <UiSidebarProvider class="relative min-h-0">
        <CustomSidebarTrigger label="Toggle the sidebar" />
        <CustomSidebarRail class="right-2" label="Toggle the sidebar" />
      </UiSidebarProvider>
    </section>
  </div>
</template>
