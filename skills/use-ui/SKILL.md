---
name: use-ui
description: 'How a Nuxt app uses the package @ostendorf-cloud/ui: install, layer, component names, labels, tokens. Use when adding the library to an app or when a screen of such an app needs a component.'
license: Apache-2.0
---

# use-ui

## Set up

- Add the package from npmjs.com: `pnpm add @ostendorf-cloud/ui`. It needs no `.npmrc` and no token.
- Only an install from GitHub Packages needs `@ostendorf-cloud:registry=https://npm.pkg.github.com` in the `.npmrc` of the app and a token. The token never goes into the repository.
- Extend the layer in `nuxt.config.ts`: `extends: ['@ostendorf-cloud/ui']`.
- The app has `typescript` 5 or 6 as a dependency.
- The layer brings Tailwind 4 and registers its own source. Add no `@source` for the library and no second Tailwind setup.
- Put `UiTooltipProvider` once around the content in `app.vue`. A `UiTooltip` with no provider above it fails with error 500. `UiSidebarProvider` brings its own.

## Components

- Components need no import. Upstream shadcn-vue components are `Ui<File>`, for example `UiButton`. Own components are `Custom<File>`, for example `CustomThemeSwitch`.
- Look for a component in the [list of components](https://github.com/ostendorf-cloud/ui/blob/main/docs/components.md) first.
- Where that page names a `Custom` component for a `Ui` component with fixed English text, use the `Custom` one.
- Pass every label as a prop, and the label of `CustomSeverityBadge` in its default slot. The props are in [Own components](https://github.com/ostendorf-cloud/ui/blob/main/docs/custom-components.md).
- Import a composable from `#ui/components/ui/<group>`, for example `useSidebar` from `#ui/components/ui/sidebar`. The path of each one is in [Composables](https://github.com/ostendorf-cloud/ui/blob/main/docs/composables.md).
- In a dialog, Cancel comes before the action. `CustomDialogFooter` with `closeLabel` does this. In a `UiDialogFooter` or `UiAlertDialogFooter`, write Cancel first.
- Put the language and the theme switch in a header with `CustomHeaderControls`.

## Parts of a site

- A site takes these from the library, and only the ones it needs: `#ui/locale`, `#ui/start-page`, `CustomSiteHeader`, `CustomStructuredSiteFooter`, `CustomLegalPage`, `CustomLegalOperator`, the `Legal*` blocks and `#ui/operator`.
- Check LICENSE and NOTICE. Use `license="Apache-2.0"` or `license="Elastic-2.0"` with `:product="{ name, line }"`. For reserved personal content use `license="reserved"` and omit the product.
- Pass `locale` (`de` or `en`), translated labels and runtime URLs. Set `repositoryUrl` only for a verified public repository. The footer supplies the license sentence and copyright.
- Replace DuxtFooter in both layouts. Keep consent controls and credits.
- Follow [Shared parts of a site](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#shared-parts-of-a-site) to switch a site over.
- Set the [`privacy_*` settings](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#4-imprint-and-privacy-page) in the deployment. Never put them in the image.
- `LegalCopies` takes the word for the files from the app in the prop `files`, in the active language.
- Operator data is set at run time. Never write it into a repository, an image or a default.
- `Legal*` components hold their own text in German and English, all rights reserved. A site of another person sets `imprint_url` and `privacy_url` to pages of its own.

## Brand

- Override the CSS variables of `app/assets/css/tokens.css` of the package in a CSS file of the app, for light in `:root` and for dark in `.dark`.
- `@nuxtjs/color-mode` comes with the layer and sets the class `dark` on `html`. Do not configure it again, also not `persistOnLoad`: the layer stores `ui-color-mode` only after the visitor chose light or dark, and removes it for system.

## Never

- Edit or copy a file of the package.
