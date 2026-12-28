---
name: use-ui
description: 'How a Nuxt app uses the package @ostendorf-cloud/ui: install, layer, component names, labels, tokens. Use when adding the library to an app or when a screen of such an app needs a component.'
license: Apache-2.0
---

# use-ui

- Follow [setup and branding](references/setup.md) for installation, providers, Tailwind and color mode.
- Extend `@ostendorf-cloud/ui` in `nuxt.config.ts`.

## Components

- Use auto-imported `Ui<File>` and `Custom<File>` components.
- Prefer the [listed replacements](https://github.com/ostendorf-cloud/ui/blob/main/docs/components.md) for fixed English text.
- Pass translated [labels](https://github.com/ostendorf-cloud/ui/blob/main/docs/custom-components.md) as props. Use the default slot for `CustomSeverityBadge`.
- Import [composables](https://github.com/ostendorf-cloud/ui/blob/main/docs/composables.md) from `#ui/components/ui/<group>`.
- Put Cancel first in dialogs. Pass `closeLabel` to `CustomDialogFooter`.
- Group language and theme switches in `CustomHeaderControls`.

## Accounts

- Follow [account setup](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#accounts) for the mount, CSRF cookie, enabled actions and session changes.
- On mail landing pages, await `takeMailLink(router, action)` in the browser before mounting `CustomAccounts` with `mail`.
- Pass translated labels to `CustomAccounts`.
- Route `navigate` and `locale` in the app.
- Reuse `ui-locale` and retire the app's language cookie during migration.

## Parts of a site

- Follow [Shared parts of a site](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#shared-parts-of-a-site) for locale, start page, header, footer and legal pages.
- Pass `docsUrl` and translated `docsLabel` to `CustomSiteHeader` for the link beside the logo.
- Remove duplicate documentation links from `links` and the default slot.
- Put repository and app actions in `#controls`.
- Use `CustomStructuredSiteFooter` for the shared license sentence and copyright.
- Check LICENSE and NOTICE. Use `license="Apache-2.0"` or `license="Elastic-2.0"` with `:product="{ name, line }"`.
- For reserved personal content use `license="reserved"` and omit the product.
- Pass `locale` (`de` or `en`), translated labels and runtime URLs.
- Resolve local links with `router.resolve(localePath('/terms')).href` to include the base path.
- Set `repositoryUrl` only for a verified public repository.
- Replace DuxtFooter in both layouts. Keep consent controls and credits.
- Supply `privacy_*` settings and operator data at deployment. Keep them out of images, repositories and defaults.
- Translate the `files` prop of `LegalCopies`.
- Respect the reserved rights on German and English `Legal*` text. For another operator, set `imprint_url` and `privacy_url` to their pages.

## Never

- Edit or copy package files.
