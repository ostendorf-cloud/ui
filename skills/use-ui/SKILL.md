---
name: use-ui
description: 'How a Nuxt app uses the package @ostendorf-cloud/ui: install, layer, component names, labels, tokens. Use when adding the library to an app or when a screen of such an app needs a component.'
license: Apache-2.0
---

# use-ui

- Follow [setup and branding](references/setup.md).
- Extend `@ostendorf-cloud/ui` in `nuxt.config.ts`.

## Components

- Use auto-imported `Ui<File>` and `Custom<File>` components.
- Use a switch for an on or off setting that takes effect at once. Give the switch a stable label. Use a checkbox for a choice saved with a form.
- Prefer the [listed replacements](https://github.com/ostendorf-cloud/ui/blob/main/docs/components.md) for fixed English text.
- Pass translated [labels](https://github.com/ostendorf-cloud/ui/blob/main/docs/custom-components.md) as props. Use the default slot for `CustomSeverityBadge`.
- Import [composables](https://github.com/ostendorf-cloud/ui/blob/main/docs/composables.md) from `#ui/components/ui/<group>`.
- Use `CustomSelect` for labeled choices. It enables search above 10 options. Pass translated option labels, group names and field text.
- Put Cancel first in dialogs. Pass `closeLabel` to `CustomDialogFooter`.
- Use `CustomPageFrame` for [page layouts](https://github.com/ostendorf-cloud/ui/blob/main/docs/custom-components.md#custompageframe). Let the shell size it.
- Compose settings with `CustomSettingsPage`, card slots and `settingsLink` from `#ui/settings`. Follow the [localized example](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#settings-page). Keep the page key stable across group changes.
- For an app with separate account and settings pages, follow the [account page migration guide](https://github.com/ostendorf-cloud/ui/blob/main/docs/account-page-migration.md). Use `CustomAccountPage` for personal controls and `CustomSidebarNavigation` for named navigation groups.

- Use the [app layout components](https://github.com/ostendorf-cloud/ui/blob/main/docs/custom-components.md#app-layouts) for marks, comparable rows, figures, tiles, detail panels and list menus.

## Layout checks

- Run [checkLayout](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#check-page-layouts) with the Playwright page and the app's list of URLs.
- Use the check for page changes in pull requests instead of reviewing screenshots.

## Integrations

- Follow [accounts and mobile host guidance](references/accounts.md) for sign-in, session changes and the account menu. Enable sign-out on other devices only after the server supports it.
- Follow [shared site guidance](references/site.md) for headers, footers, pictures and legal pages.

## Language models

- Connect [CustomAiSettings](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#language-model-settings) to protected draft tests. Handle `area` with the supplied entry and requested value.
- Supply short disclosure lists, readable receiver names and a documentation link through `presentation`.
- Bind consent to the saved destination.
- Enforce roles, location and budgets server-side.

## Never

- Edit or copy package files.
