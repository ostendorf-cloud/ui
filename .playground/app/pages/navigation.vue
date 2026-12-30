<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { menuLabels } from '../menu'

import { Folder, Home, Settings } from '@lucide/vue'
import { navigationMenuTriggerStyle } from '#ui/components/ui/navigation-menu'
const signedOut = ref(false)

const locale = ref('en-US')
const locales = [
  { name: 'English', code: 'en-US' },
  { name: 'Deutsch', code: 'de-DE' },
]
const page = ref(2)
const step = ref(2)
const steps = ['Account', 'Project', 'Review']
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Navigation</h1>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Tabs</h2>
      <UiTabs default-value="one" class="max-w-md">
        <UiTabsList>
          <UiTabsTrigger value="one">Overview</UiTabsTrigger>
          <UiTabsTrigger value="two">Activity</UiTabsTrigger>
          <UiTabsTrigger value="three" disabled>Disabled</UiTabsTrigger>
        </UiTabsList>
        <UiTabsContent value="one">The overview panel.</UiTabsContent>
        <UiTabsContent value="two">The activity panel.</UiTabsContent>
      </UiTabs>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Breadcrumb</h2>
      <UiBreadcrumb>
        <UiBreadcrumbList>
          <UiBreadcrumbItem
            ><UiBreadcrumbLink href="#">Projects</UiBreadcrumbLink></UiBreadcrumbItem
          >
          <UiBreadcrumbSeparator />
          <UiBreadcrumbItem><UiBreadcrumbEllipsis /></UiBreadcrumbItem>
          <UiBreadcrumbSeparator />
          <UiBreadcrumbItem><UiBreadcrumbPage>Tasks</UiBreadcrumbPage></UiBreadcrumbItem>
        </UiBreadcrumbList>
      </UiBreadcrumb>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Pagination</h2>
      <UiPagination v-slot="{ page: current }" v-model:page="page" :total="50" :items-per-page="10">
        <UiPaginationContent v-slot="{ items }">
          <UiPaginationPrevious />
          <template v-for="(item, index) in items" :key="index">
            <UiPaginationItem
              v-if="item.type === 'page'"
              :value="item.value"
              :is-active="item.value === current"
            >
              {{ item.value }}
            </UiPaginationItem>
            <UiPaginationEllipsis v-else :index="index" />
          </template>
          <UiPaginationNext />
        </UiPaginationContent>
      </UiPagination>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Navigation menu</h2>
      <UiNavigationMenu>
        <UiNavigationMenuList>
          <UiNavigationMenuItem>
            <UiNavigationMenuTrigger>Products</UiNavigationMenuTrigger>
            <UiNavigationMenuContent>
              <ul class="grid w-64 gap-1 p-2">
                <li><UiNavigationMenuLink href="#">Tasks</UiNavigationMenuLink></li>
                <li><UiNavigationMenuLink href="#">Workflows</UiNavigationMenuLink></li>
              </ul>
            </UiNavigationMenuContent>
          </UiNavigationMenuItem>
          <UiNavigationMenuItem>
            <UiNavigationMenuLink href="#" :class="navigationMenuTriggerStyle()">
              Documentation
            </UiNavigationMenuLink>
          </UiNavigationMenuItem>
        </UiNavigationMenuList>
      </UiNavigationMenu>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Stepper</h2>
      <UiStepper v-model="step" class="flex w-full max-w-lg items-start gap-2">
        <UiStepperItem
          v-for="(label, index) in steps"
          :key="label"
          :step="index + 1"
          class="relative flex flex-1 flex-col items-center"
        >
          <UiStepperTrigger class="flex flex-col items-center gap-2">
            <UiStepperIndicator>{{ index + 1 }}</UiStepperIndicator>
            <UiStepperTitle>{{ label }}</UiStepperTitle>
          </UiStepperTrigger>
          <UiStepperSeparator
            v-if="index < steps.length - 1"
            class="absolute left-[calc(50%+20px)] right-[calc(-50%+10px)] top-5 h-px"
          />
        </UiStepperItem>
      </UiStepper>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Sidebar</h2>
      <div class="overflow-hidden rounded-md border">
        <UiSidebarProvider class="min-h-72">
          <UiSidebar collapsible="none" class="border-r">
            <UiSidebarHeader class="px-4 py-3 text-sm font-semibold">Workspace</UiSidebarHeader>
            <UiSidebarContent>
              <UiSidebarGroup>
                <UiSidebarGroupLabel>Views</UiSidebarGroupLabel>
                <UiSidebarGroupContent>
                  <UiSidebarMenu>
                    <UiSidebarMenuItem>
                      <UiSidebarMenuButton is-active class="h-10"
                        ><Home /> Inbox</UiSidebarMenuButton
                      >
                    </UiSidebarMenuItem>
                    <UiSidebarMenuItem>
                      <UiSidebarMenuButton class="h-10"><Folder /> Projects</UiSidebarMenuButton>
                      <UiSidebarMenuBadge>4</UiSidebarMenuBadge>
                    </UiSidebarMenuItem>
                    <UiSidebarMenuItem>
                      <UiSidebarMenuButton class="h-10"><Settings /> Settings</UiSidebarMenuButton>
                    </UiSidebarMenuItem>
                    <UiSidebarMenuItem><UiSidebarMenuSkeleton /></UiSidebarMenuItem>
                  </UiSidebarMenu>
                </UiSidebarGroupContent>
              </UiSidebarGroup>
            </UiSidebarContent>
            <UiSidebarFooter class="px-4 py-3 text-xs text-muted-foreground"
              ><span v-if="signedOut">Signed out</span
              ><CustomUserMenu
                v-model="locale"
                name="Example Reader with a very long display name"
                :labels="menuLabels"
                :locales="locales"
                account-id="reader"
                settings-to="/settings"
                @sign-out="signedOut = true"
                ><UiDropdownMenuItem>Extra</UiDropdownMenuItem></CustomUserMenu
              ></UiSidebarFooter
            >
          </UiSidebar>
          <UiSidebarInset class="p-4">
            <UiSidebarTrigger aria-label="Toggle the sidebar" />
            <p class="mt-4 text-sm text-muted-foreground">The content next to the sidebar.</p>
          </UiSidebarInset>
        </UiSidebarProvider>
      </div>
    </section>
  </div>
</template>
