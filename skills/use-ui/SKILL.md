---
name: use-ui
description: 'How a Nuxt app uses the package @ostendorf-cloud/ui: install, layer, component names, labels, tokens. Use when adding the library to an app or when a screen of such an app needs a component.'
license: Apache-2.0
---

# use-ui

- Follow [setup and branding](references/setup.md).
- Extend `@ostendorf-cloud/ui` in `nuxt.config.ts`.

## Components

- Use CustomUserMenu in the sidebar or its button variant in a header.
- Offer language and theme in the user menu, signed-out header controls and General.
- Use CustomSignInButtons with a {provider} placeholder for provider sign-in.
- Add both configs from app/eslint.mjs to the Nuxt lint config.

- Use auto-imported `Ui<File>` and `Custom<File>` components.
- Prefer the [listed replacements](https://github.com/ostendorf-cloud/ui/blob/main/docs/components.md) for fixed English text.
- Pass translated [labels](https://github.com/ostendorf-cloud/ui/blob/main/docs/custom-components.md) as props. Use the default slot for `CustomSeverityBadge`.
- Import [composables](https://github.com/ostendorf-cloud/ui/blob/main/docs/composables.md) from `#ui/components/ui/<group>`.
- Use `CustomSelect` for labeled choices. It enables search above 10 options. Pass translated option labels, group names and field text.
- Put Cancel first in dialogs. Pass `closeLabel` to `CustomDialogFooter`.
- Group language and theme switches in `CustomHeaderControls`.
- Use `CustomPageFrame` inside the main region for full, split or reading pages. Let the shell give the frame the available width. Use the aside in a split frame for a preview or summary.
- Compose settings with `CustomSettingsPage`, available card slots and `settingsLink` from `#ui/settings`. Follow the [localized example](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#settings-page). Keep the page key stable across group changes.

## Language models

- Connect [CustomAiSettings](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#language-model-settings) to protected draft tests.
- Bind consent to the saved destination.
- Enforce roles, location and budgets server-side.

## Accounts

- Pass accountDeletionLabels for the locale as labels.accountDeletion with accounts-go v0.6.0.
- Share useAccounts with CustomAccountDeletion at the end of General and provide translated consequences.
- Use CustomAccountDeletionPage on a dedicated route after takeMailLink removes the fragment.

- Follow [account setup](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#accounts) for the mount, CSRF cookie, enabled actions and session changes.
- Await `takeProviderReturn(router, config)` before mounting with `providerReturn` on the configured `providerReturnPath`.
- On mail landing pages, await `takeMailLink(router, action)` in the browser before mounting `CustomAccounts` with `mail`.
- Translate `CustomAccounts` labels.
- With accounts-go v0.4.0, supply `labels.access` and `labels.invitations` on sign-in and return routes.
- Use `mailLogin` or `invitation` for [landing routes](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#invitations-and-email-sign-in).
- Pass [manager choices](https://github.com/ostendorf-cloud/ui/blob/main/docs/custom-components.md#customaccounts) only for authorized issuers.
- For [scoped invitations](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#invitations-for-a-scope), set `manager.scope`, hide unavailable actions with `create: false` or `revoke: false` and check the payload in the `invitation` slot.
- Supply `labels.editor` with accounts-go v0.3.0 for profile editing.
- Handle session changes with `account` and update the same person's identity with `profile`.
- Give `CustomAvatar` a stable `accountId`, the name or full email as `identity` and an authorized `pictureUrl` when available.
- Set `decorative` beside visible identity text.
- Route `navigate` and `locale`.
- Reuse `ui-locale` and retire the app's language cookie during migration.

## Parts of a site

- Follow [Shared parts of a site](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#shared-parts-of-a-site).
- Give `CustomSiteHeader` `docsUrl` and translated `docsLabel`.
- Avoid duplicate links.
- Put repository and app actions in `#controls`.
- Give `CustomExpandablePicture` local preview and full paths, preview dimensions and translated alt, open and close labels. Pass dark paths only when they differ.
- Let both footers wrap project and legal links together. Keep the license sentence below them.
- Use `CustomStructuredSiteFooter` for the shared license sentence and copyright.
- Check LICENSE and NOTICE. Use `license="Apache-2.0"` or `license="Elastic-2.0"` with `:product="{ name, line }"`.
- Omit the product for `license="reserved"` (personal content).
- Pass `locale` (`de` or `en`), translated labels and runtime URLs.
- Include the base path with `router.resolve(localePath('/terms')).href`.
- Verify public access before setting `repositoryUrl`.
- Pass `version` with a translated label to either footer. Reuse `CustomAppVersion` beside signed-in legal links.
- Replace DuxtFooter in both layouts. Keep consent controls and credits.
- Supply `privacy_*` settings and operator data at deployment. Exclude them from images, repositories and defaults.
- Translate the `files` prop of `LegalCopies`.
- Put `LegalModelProvider` inside the model section. Omit `shared-model` for the default recipient wording.
- If users can choose a personal model, pass `shared-model` to name only the shared model’s provider.
- Keep both country markers for either wording. Deploy one country for both languages or a country per language.
- Respect reserved `Legal*` rights. Set `imprint_url` and `privacy_url` for other operators.

## Never

- Edit or copy package files.

## Mobile hosts

- Use `{ mount: '/auth', csrfCookie: 'csrf' }` on the web. Fetch injection alone keeps browser behavior.
- For a phone use `{ mount: chosenHttpsMount, fetch: hostFetch, mobile: { signal, signIn, verify, signOut } }`. Check the exact HTTPS origin and mount path before attaching credentials. Reject escapes, user information, queries and fragments in the mount. Omit cookies and reject redirects before following them.
- Keep sign-in, fresh proof, bearer storage and refresh in the host. Honor cancellation. Abort and remount on server change. Use `state.signOut()` for the mobile menu. Revoke when reachable and erase local data even offline and after accepted deletion. If mobile sign-out fails after email confirmation, handle cleanup in the host. The page shows a warning and withholds `deleted`.
- Select `mobilePrivacy['en-US'].cache` or the matching `de-DE` text from `#ui/legal/text` inside CustomLegalPage. Opt into `distribution`, `push` and `unlock` separately. Confirm wording before enabling it. Check the published version and real host flows for My Wishes task 2302.
