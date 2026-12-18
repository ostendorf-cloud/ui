<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { toast } from 'vue-sonner'

const showStatus = ref(true)
const person = ref('ada')
const commandOpen = ref(false)
</script>

<template>
  <div class="space-y-12">
    <h1 class="text-2xl font-semibold">Overlays</h1>
    <UiToaster />

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Dialog, alert dialog, sheet and drawer</h2>
      <div class="flex flex-wrap gap-3">
        <UiDialog>
          <UiDialogTrigger as-child><UiButton variant="outline">Dialog</UiButton></UiDialogTrigger>
          <UiDialogContent>
            <UiDialogHeader>
              <UiDialogTitle>Edit name</UiDialogTitle>
              <UiDialogDescription
                >The name is shown to everyone in the project.</UiDialogDescription
              >
            </UiDialogHeader>
            <UiInput aria-label="Name" model-value="Ada" />
            <UiDialogFooter>
              <UiDialogClose as-child><UiButton variant="outline">Cancel</UiButton></UiDialogClose>
              <UiButton>Save</UiButton>
            </UiDialogFooter>
          </UiDialogContent>
        </UiDialog>

        <UiAlertDialog>
          <UiAlertDialogTrigger as-child>
            <UiButton variant="destructive">Alert dialog</UiButton>
          </UiAlertDialogTrigger>
          <UiAlertDialogContent>
            <UiAlertDialogHeader>
              <UiAlertDialogTitle>Delete the project</UiAlertDialogTitle>
              <UiAlertDialogDescription>This cannot be undone.</UiAlertDialogDescription>
            </UiAlertDialogHeader>
            <UiAlertDialogFooter>
              <UiAlertDialogCancel>Cancel</UiAlertDialogCancel>
              <UiAlertDialogAction>Delete</UiAlertDialogAction>
            </UiAlertDialogFooter>
          </UiAlertDialogContent>
        </UiAlertDialog>

        <UiSheet>
          <UiSheetTrigger as-child><UiButton variant="outline">Sheet</UiButton></UiSheetTrigger>
          <UiSheetContent>
            <UiSheetHeader>
              <UiSheetTitle>Filters</UiSheetTitle>
              <UiSheetDescription>Narrow the list.</UiSheetDescription>
            </UiSheetHeader>
          </UiSheetContent>
        </UiSheet>

        <UiDrawer>
          <UiDrawerTrigger as-child><UiButton variant="outline">Drawer</UiButton></UiDrawerTrigger>
          <UiDrawerContent>
            <UiDrawerHeader>
              <UiDrawerTitle>Details</UiDrawerTitle>
              <UiDrawerDescription>Opens from the bottom edge.</UiDrawerDescription>
            </UiDrawerHeader>
            <UiDrawerFooter>
              <UiDrawerClose as-child><UiButton variant="outline">Close</UiButton></UiDrawerClose>
            </UiDrawerFooter>
          </UiDrawerContent>
        </UiDrawer>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Popover, tooltip and hover card</h2>
      <div class="flex flex-wrap gap-3">
        <UiPopover>
          <UiPopoverTrigger as-child
            ><UiButton variant="outline">Popover</UiButton></UiPopoverTrigger
          >
          <UiPopoverContent>A short note that belongs to the button.</UiPopoverContent>
        </UiPopover>
        <UiTooltip>
          <UiTooltipTrigger as-child
            ><UiButton variant="outline">Tooltip</UiButton></UiTooltipTrigger
          >
          <UiTooltipContent>Shown on hover and on focus</UiTooltipContent>
        </UiTooltip>
        <UiHoverCard>
          <UiHoverCardTrigger as-child
            ><UiButton variant="link">Hover card</UiButton></UiHoverCardTrigger
          >
          <UiHoverCardContent>More context about the link.</UiHoverCardContent>
        </UiHoverCard>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Menus</h2>
      <div class="flex flex-wrap items-start gap-6">
        <UiDropdownMenu>
          <UiDropdownMenuTrigger as-child>
            <UiButton variant="outline">Dropdown menu</UiButton>
          </UiDropdownMenuTrigger>
          <UiDropdownMenuContent class="w-56">
            <UiDropdownMenuLabel>Account</UiDropdownMenuLabel>
            <UiDropdownMenuSeparator />
            <UiDropdownMenuGroup>
              <UiDropdownMenuItem
                >Profile <UiDropdownMenuShortcut>P</UiDropdownMenuShortcut></UiDropdownMenuItem
              >
              <UiDropdownMenuItem disabled>Billing</UiDropdownMenuItem>
            </UiDropdownMenuGroup>
            <UiDropdownMenuCheckboxItem v-model="showStatus"
              >Show status</UiDropdownMenuCheckboxItem
            >
            <UiDropdownMenuRadioGroup v-model="person">
              <UiDropdownMenuRadioItem value="ada">Ada</UiDropdownMenuRadioItem>
              <UiDropdownMenuRadioItem value="alan">Alan</UiDropdownMenuRadioItem>
            </UiDropdownMenuRadioGroup>
            <UiDropdownMenuSub>
              <UiDropdownMenuSubTrigger>More</UiDropdownMenuSubTrigger>
              <UiDropdownMenuSubContent>
                <UiDropdownMenuItem>Export</UiDropdownMenuItem>
              </UiDropdownMenuSubContent>
            </UiDropdownMenuSub>
          </UiDropdownMenuContent>
        </UiDropdownMenu>

        <UiContextMenu>
          <UiContextMenuTrigger
            class="flex h-24 w-56 items-center justify-center rounded-md border border-dashed text-sm"
          >
            Right click here
          </UiContextMenuTrigger>
          <UiContextMenuContent class="w-48">
            <UiContextMenuLabel>Actions</UiContextMenuLabel>
            <UiContextMenuItem>Copy</UiContextMenuItem>
            <UiContextMenuSeparator />
            <UiContextMenuItem>Delete</UiContextMenuItem>
          </UiContextMenuContent>
        </UiContextMenu>

        <UiMenubar>
          <UiMenubarMenu>
            <UiMenubarTrigger>File</UiMenubarTrigger>
            <UiMenubarContent>
              <UiMenubarItem>New <UiMenubarShortcut>N</UiMenubarShortcut></UiMenubarItem>
              <UiMenubarSeparator />
              <UiMenubarItem>Close</UiMenubarItem>
            </UiMenubarContent>
          </UiMenubarMenu>
          <UiMenubarMenu>
            <UiMenubarTrigger>Edit</UiMenubarTrigger>
            <UiMenubarContent>
              <UiMenubarItem>Undo</UiMenubarItem>
            </UiMenubarContent>
          </UiMenubarMenu>
        </UiMenubar>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-lg font-medium">Command and toast</h2>
      <div class="flex flex-wrap items-start gap-6">
        <UiCommand class="max-w-sm rounded-md border">
          <UiCommandInput placeholder="Type a command" />
          <UiCommandList>
            <UiCommandEmpty>Nothing found.</UiCommandEmpty>
            <UiCommandGroup heading="Actions">
              <UiCommandItem value="new">New task</UiCommandItem>
              <UiCommandItem value="open">Open project</UiCommandItem>
            </UiCommandGroup>
          </UiCommandList>
        </UiCommand>
        <UiButton variant="outline" @click="commandOpen = true">Command dialog</UiButton>
        <UiCommandDialog v-model:open="commandOpen">
          <UiCommandInput placeholder="Type a command" />
          <UiCommandList>
            <UiCommandEmpty>Nothing found.</UiCommandEmpty>
            <UiCommandGroup heading="Actions">
              <UiCommandItem value="new">New task</UiCommandItem>
            </UiCommandGroup>
          </UiCommandList>
        </UiCommandDialog>
        <UiButton
          variant="outline"
          @click="toast('Saved', { description: 'The change is stored.' })"
        >
          Toast
        </UiButton>
      </div>
    </section>
  </div>
</template>
