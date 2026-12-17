<script setup lang="ts">
const locale = ref('de-DE')
const locales = [
  { code: 'en-US', name: 'English' },
  { code: 'de-DE', name: 'Deutsch' },
]
const page = ref(3)
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Custom components</h1>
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
      <div class="flex flex-wrap items-center gap-4">
        <CustomLanguageSwitch v-model="locale" label="Language" :locales="locales" />
        <span class="text-sm text-muted-foreground">Chosen: {{ locale }}</span>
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
        previous-label="Previous"
        next-label="Next"
        ellipsis-label="More pages"
      />
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Dialog with a labelled close button</h2>
      <UiDialog>
        <UiDialogTrigger as-child><UiButton variant="outline">Open</UiButton></UiDialogTrigger>
        <CustomDialogContent close-label="Close">
          <UiDialogHeader>
            <UiDialogTitle>Edit name</UiDialogTitle>
            <UiDialogDescription>The name is shown to everyone in the project.</UiDialogDescription>
          </UiDialogHeader>
        </CustomDialogContent>
      </UiDialog>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Sidebar trigger</h2>
      <UiSidebarProvider class="min-h-0">
        <CustomSidebarTrigger label="Toggle the sidebar" />
      </UiSidebarProvider>
    </section>
  </div>
</template>
