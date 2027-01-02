# Own components

The own components live in `app/components/custom/` and have the prefix `Custom`. The [legal pages](#legal-pages) supply their text. The [structured footer](#customstructuredsitefooter) supplies the license sentence and copyright. Every label, title and accessible name is a required prop, so the app passes the words of its active language. The playground page `.playground/app/pages/custom.vue` shows each one with English words.

An own component wraps an upstream component. [Components of the library](components.md) says which one replaces which. Where a table below says an attribute passes through, the wrapper has one root component, so every attribute and every event listener you set lands on the upstream component.

## CustomSelect

Bind a string with `v-model` and pass `options` as an array of `{ value, label, group?, disabled? }`.
Each value is unique. Use the same group label on consecutive entries to display them under a shared heading.
Lists of up to 10 options use the browser's native select. Larger lists support searching by option label or group.
Disabled options count toward the threshold. Headings do not.

Pass translated `label`, `searchLabel` (the search placeholder), and `emptyText` (the message when no options match).
Pass `hint` and `error` for field feedback and `disabled` to disable the whole field.
See the [playground examples](../.playground/app/SelectExamples.vue).

## App layouts

Use [the account page migration guide](account-page-migration.md) to compose `CustomAccountPage` with existing profile and security controls and add `CustomSidebarNavigation` to an app shell.

The optional `#devices-action` slot places a control beside the devices heading when the page renders `#devices`. See [Sign out all other devices](account-page-migration.md#sign-out-all-other-devices) for the browser session action.

Open the [app parts playground](../.playground/app/pages/app-parts.vue) to try the components together.

| Component              | Use                                                                                                                                                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CustomMark`           | Pass a stable `colorKey`, plus `logo`, `initials` or an icon in the default slot. Set `tone` to blue, teal, violet, amber, green, red, slate, indigo or pink to override the palette choice. Set `soft` for a tinted tile with a colored icon. The adjacent heading names the item. |
| `CustomFigureStrip`    | Pass `figures` with `label`, formatted `value` and optional `detail`. The first four share one card. Set `tone` to `income` for a green value.                                                                                                                                      |
| `CustomDetailList`     | Wrap rows with the same columns in one card to align them.                                                                                                                                                                                                                          |
| `CustomDetailRow`      | Pass `title`, optional `subtitle`, `columns` with label and value, `amount` and `state`. Use the `mark` slot for its mark, and `decision` for independent actions. Listen for `open` or place the row in a detail panel's trigger slot.                                             |
| `CustomConnectionTile` | Pass `title`, `state` and optional `access`, `accounts` and `lastSync` as display text. Set `tone` to `success` or `destructive`. Pass an `action` label to replace the arrow and handle the `action` event. Use the `mark` slot and handle `open`.                                 |
| `CustomAddTile`        | Pass `title` and optional `description`. Handle `open` and use the `mark` slot to replace the plus icon.                                                                                                                                                                            |
| `CustomChoiceTiles`    | Bind the chosen value with `v-model`. Pass a group `label` and `choices` with value, label, optional description and disabled state. The `mark` and `actions` slots receive the value.                                                                                              |
| `CustomDetailPanel`    | Pass `title`, `closeLabel` and optional `description`. Use the `mark` slot for the header. Put the control that opens it in `trigger`. The default slot receives a `close` function.                                                                                                |
| `CustomListMenu`       | Pass `label`, `groups` with key, label and labeled options, and a `selection` keyed by group. Apply the key and value from `select`.                                                                                                                                                |

For a shareable detail panel, set `address` to a query key and a public value for the item. Opening adds a history entry. Closing goes back to the previous list when opened there, or removes the query value when opened from a direct link. For a panel without an address, bind `v-model:open` if you need to close it from app code.

## CustomAiSettings

Mount one panel for the current person or organization. Import types from `#ui/ai-settings`. See [language model settings](using-in-an-app.md#language-model-settings) for server responsibilities and the [offline demo](../.playground/app/ai-settings/DemoAiSettings.vue) for both languages.

Use the optional `scope` slot for the person and household links and `consent-status` for the consent status beside the selected household’s switch. The `sharing-details` slot opens under the three disclosure columns with `presentation.sharing.detailsLabel` as its summary. The operator tile displays the endpoint host, model, location, usage and test from the supplied model, usage and labels. Use `automation` for app-owned controls such as a minimum score slider. Save each change through the app and report the result in that slot.

The switch reflects the saved selection and consent, including when a request fails. Turning it on opens a confirmation that names the receiver. Connect, edit, test a draft and remove in the own model panel.

```vue
<CustomAiSettings
  :settings="snapshot"
  :policy="policy"
  :presets="presets"
  :locale="locale"
  :labels="locale === 'de-DE' ? german : english"
  :disclosure="{
    selection: disclosedId,
    data:
      locale === 'de-DE'
        ? 'Der Anbieter erhält deine Frage und den ausgewählten Text.'
        : 'The provider receives your question and the selected text.',
  }"
  :draft-disclosure="draftDisclosure"
  :presentation="presentation"
  :usage="usage"
  :status="status"
  @area="changeArea"
  @draft="describeDraft"
  @test="probe"
  @save="save"
  @remove="remove"
  @enable="enable"
  @disable="disable"
/>
```

| Prop               | Value                                                                                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `settings`         | `AiSettings` with subject ID, kind, display name, optional operator and own selection and optional consent ID. Each selection includes provider, country and eligibility. Only the own selection includes `hasKey`. |
| `policy`           | `AiPolicy` controls editing and own models. Its synchronous `approve` checks each model. Optional `localEndpoints` lists exact exceptions.                                                                          |
| `presets`          | Approved `AiModel[]` with protocol, endpoint and name. Pass an empty array for manual entry alone.                                                                                                                  |
| `labels`, `locale` | [English and German AiLabels](../.playground/app/ai-settings/labels.ts) and the tag for number formatting, such as `en-US` or `de-DE`.                                                                              |
| `disclosure`       | Optional `AiDisclosure`. Enabling requires the selected ID, provider name and a description of the data sent.                                                                                                       |
| `draftDisclosure`  | Optional copy of the draft model with provider and data description. The panel hides stale descriptions.                                                                                                            |
| `presentation`     | Optional `AiPresentation` with the purpose, display names, processing locations, receivers, area status, short disclosure lists and documentation link.                                                             |
| `usage`            | Optional `AiUsage` with today's tokens and daily limit.                                                                                                                                                             |
| `status`           | Optional `AiStatus`. Return a new object with the request ID, subject and result for each transition.                                                                                                               |

Set `labels.location` to show the operator location in the list of model facts.

The `area` event carries the supplied area entry and the requested boolean. The switch reflects the entry until the app updates it. Pending approval disables that switch.

The `draft` event carries an approved model without credentials or `undefined` to clear the preview. All actions include `id` and `subject`. Both `save` and draft `test` carry an `entry` with either `retain: true` or `retain: false` and a replacement key. A saved `test` and `enable` carry the selection ID instead. The `disable` and `remove` events need only the request identifiers.

The panel locks actions while `pending`. Return `updated` with the confirmed snapshot or `failed` for a failed change. For tests use the following results.

| Result                          | Evidence                                                                 |
| ------------------------------- | ------------------------------------------------------------------------ |
| `success`                       | The synthetic schema and tool checks passed.                             |
| `refused`, `unknown`            | The provider explicitly rejected the key or identified an unknown model. |
| `invalidAddress`, `unreachable` | Address validation failed or the service could not reach the endpoint.   |
| `schema`, `tools`               | The model lacks the required capability.                                 |
| `limited`, `truncated`          | The provider applied a quota or cut the response at the output limit.    |
| `budget`                        | The app denied the request under its token budget.                       |
| `inconclusive`                  | The evidence does not establish a more specific result.                  |

## CustomSignIn

For a standalone page, create one account state in setup. Mount after [provider return preparation](using-in-an-app.md#provider-redirects). Keep this state through the factor step and destination navigation.

```vue
<script setup lang="ts">
import { useAccounts } from '#ui/accounts'

const state = useAccounts(
  config,
  () => labels.value,
  undefined,
  mail,
  providerReturn,
  () => locale.value,
)
</script>
<template>
  <CustomSignIn
    primary
    :state="state"
    :labels="labels"
    :heading="title"
    :divider="orLabel"
    :legal="links"
  >
    <template #logo><AppLogo /></template>
  </CustomSignIn>
</template>
```

Use `primary` for the page heading. Center the component on the page with mobile gutters. Put one locale switch in the host header. Supply translated account labels, a heading, the word between password and other methods, and optional legal links as `{ href, label }[]`. See the [standalone example](../.playground/app/pages/sign-in.vue). The host handles the account after sign-in. Installed clients keep their server choice and host sign-in.

For an integrated view, pass `:sign-in="{ heading: title, divider: orLabel, legal: links }"` and the same `logo` slot to `CustomAccounts`. It uses the login label by default and omits optional content. Pass `:state="state"` to share an existing state. Render only one sign-in view at a time. Activating a provider starts the request immediately. Review the target and submit a protected settings change separately after proof.

### One external provider

If your app handles one OIDC provider without the accounts API, pass its stable `id` and optional logo `kind`. Translate the full button label, for example “Sign in” or “Sign in with Google”. The button emits `choose(id)` synchronously. Start navigation immediately in the handler. Replace `/login/` with your app’s route. Set `busy` to disable the button during navigation. It defaults to false.

```vue
<script setup lang="ts">
const { t } = useI18n()
const provider = { id: 'work', kind: 'google' }
const busy = ref(false)

function choose(id: string) {
  busy.value = true
  window.location.assign('/login/' + encodeURIComponent(id))
}
</script>

<template>
  <CustomSignIn
    primary
    :provider="provider"
    :heading="t('signInHeading')"
    :button-label="t('signIn')"
    :busy="busy"
    @choose="choose"
  />
</template>
```

The app handles discovery, redirects and sessions. For accounts-go, even with one provider, keep `state` and `labels` for account actions and return handling.

## CustomAccounts

Use one panel per app shell. It shows sign-in when signed out and the profile menu, security settings and enabled account actions after sign-in. [Connect the panel](using-in-an-app.md#accounts) to the app's account mount.

```vue
<CustomAccounts
  :config="config"
  :provider-return="providerReturn"
  :actions="{ apiKeys: false }"
  :labels="accountLabels"
  :locale="locale"
  :locales="locales"
  @navigate="openAccount"
  @account="updateAccount"
  @profile="updateIdentity"
  @locale="switchLocale"
/>
```

| Prop             | Type                             | Default     | Description                                                                                                                                                |
| ---------------- | -------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config`         | `AccountConfig`                  | required    | Same-origin mount, readable cookie name and provider navigation. Keep this configuration stable for the panel's lifetime.                                  |
| `labels`         | `AccountLabels`                  | required    | Translated field and button names, feedback and a `problems` map keyed by Problem code. Unknown codes and HTTP 404 use `error`.                            |
| `locale`         | `string`                         | required    | Active language tag                                                                                                                                        |
| `locales`        | `{code: string, name: string}[]` | required    | Available languages with their own names                                                                                                                   |
| `actions`        | `AccountActions`                 | all enabled | Set `deletion`, `apiKeys`, `totpSetup` or `confirmationMail` to false to omit that action and its requests. Existing authenticator challenges still apply. |
| `providerReturn` | `ProviderReturn`                 | absent      | Single-use result from [provider redirects](using-in-an-app.md#provider-redirects). Pass it on mount.                                                      |
| `mail`           | `MailLink`                       | absent      | Email confirmation, reset, sign-in, invitation or independent confirmation proof for this mount.                                                           |
| `destination`    | `string`                         | absent      | Localized destination for an invitation.                                                                                                                   |
| `manager`        | `InvitationManager`              | absent      | Public inviter name, choices and optional `scope` (string). Set `create` or `revoke` to false to hide the form or revoke buttons. Both default to true.    |

Supply `labels.access` for email sign-in and the open, invitation-only and closed registration messages. Supply both `labels.access` and `labels.invitations` for [invitation links and management](using-in-an-app.md#invitations-and-email-sign-in). Both groups are optional. Older servers can still use the boolean `signup` flag.

`CustomAccountInvitation` uses the panel's `state`, `labels` and optional `destination`. It emits `switchAccount` to sign out. A preview shows the public inviter and purpose, the current account and any need to confirm an address. An invalid, expired, used or revoked invitation shows only its status. An existing account needs a separate acceptance click.

`CustomAccountInvitations` takes `config`, `manager`, `labels` and `locale`. The panel reloads the session on `lost`. Each row shows the purpose, email address when available or ID otherwise, and local expiry time. You can retry failed reads. A permission denial clears the list and the link. Copy a new link before leaving or making another change. If copying fails, select the link and copy it manually.

In shared settings, the account section lists password, two-factor authentication and email confirmation separately. The server decides whether to deliver a confirmation email when someone selects Send. Passkeys show their creation date and a readable name, and linked providers show the address returned by the server.

For [scoped invitations](using-in-an-app.md#invitations-for-a-scope), `CustomAccounts` and `CustomAccountInvitations` expose the `invitation` slot with the prop `invitation` of type `Schema['InvitationMetadata']`. The slot adds content before the expiry time. Personal lists omit the slot.

The panel emits `account` with the current account when its ID changes and with undefined on sign-out. It emits `navigate` for the account menu item and `locale` with the chosen code. The app supplies both routes.

While the first reads run, the panel announces progress. A failed read offers retry. A challenge keeps sign-in open until the user enters an authenticator or recovery code. A credential change can ask for fresh proof. Deletion asks for a password, passkey or linked provider when the account has one. Without any of them, a recent sign-in can request the [deletion email](using-in-an-app.md#delete-an-account-without-a-password). When the server answers `accepted`, access is disabled and cleanup is pending. Copy recovery codes and new API keys before closing the dialog. If the account refresh fails, the dialog still shows the issued value. Close it and retry the refresh. If two identities have the same provider and email, compare their subject IDs before unlinking one. Compare key IDs before revoking a key with the same name and scope as another key.

Supply `labels.editor` to enable the Profile section. Use [the English and German sets](../.playground/app/accounts/labels.ts) for the complete `ProfileLabels` keys. The panel emits `profile` with a `ProfileAccount` when a saved name or the picture version changes for the same ID. Both events carry the optional `displayName`, `firstName`, `lastName`, `pictureUrl` and `pictureVersion` when available.

During a provider return, `state.returning` stays true until completion or dismissal. The panel hides the profile editor and blocks profile changes during this time. A verified action sets `state.verified` and opens with empty fields. Request any additional factor and wait for explicit submission. Use `dismiss` to discard the proof or close an error. Call `reload` on external session changes to discard pending state.

### Account controls

`CustomAccountProfile` takes `email` when signed in and requires `pending`, `labels`, `locale` and `locales`. It emits `navigate`, `logout` and `locale`. It stores an explicit choice under `ui-locale`. Pass `accountId` for an avatar and optionally `displayName`, nullable `firstName` and `lastName`, and `pictureUrl`. The menu prefers the display name and falls back to the separate names joined with a space. It shows the full email once.

`CustomProfileEditor` takes the signed-in `account`, the shared `state` from `useAccounts`, the editor `labels` and a translated `cancel` label. Key it by account ID. It calls `state.saveProfile` for each save. Pass `labels.names` for the separate first and last name fields and their clear labels. Each field saves independently. Clearing sends null for that field. Choosing a picture lets the person pan and zoom locally. Only Save uploads the square.

`CustomAccountActions` takes `commands`, `labels` and `pending`. It emits `choose` with an offered command. `CustomAccountForm` takes `command`, `state` and `labels` in a settings dialog or inline with the `inline` prop and emits `submit` with the fields and the method `recent`. The form includes the confirmation dialog. It asks for a code itself after provider verification, during sign-in completion or when confirming authenticator setup. See [the panel](../app/components/custom/CustomAccounts.vue) for the bindings and [the demo](../.playground/app/accounts/DemoAccounts.vue) for two language sets.

`CustomIdentityConfirmation` takes `state: IdentityConfirmationState` and `labels: AccountLabels`. If you build your own form around `useAccounts`, render `<CustomIdentityConfirmation :state="state.identity" :labels="labels" />` inside the host dialog. Await `state.submit(values)` until the action finishes or the person cancels.

The dialog opens with a list of methods, a password field or a code field. A recovery code can replace the authenticator code. While a request runs, the dialog disables the choices and ignores dismissal. Escape or a click outside cancels an idle dialog. Errors appear in its status message. Set `labels.confirmation` from `accountConfirmationLabels[locale]`. Without it the dialog uses the existing verification labels and omits the sentence.

When a sign-in is too old to request the deletion email, `state.view` is `reauthenticate`. The dialog then shows one button that ends the current session. Two optional labels describe this view. Without `confirmation.signInAgainText` it shows `problems.fresh_authentication_required`, then `verify`. Without `confirmation.signInAgain` the button shows `login`. If sign-out fails, the dialog stays open for another attempt or for canceling. Canceling keeps the session. See [Confirm an app action](using-in-an-app.md#confirm-an-app-action).

Pass `labels.manageProvider` to show trusted HTTPS links for linked provider accounts. Pass `labels.sessions` to add `CustomAccountSessions` for cookie sessions. It lists creation, last-use and expiry times in `locale`, marks the current session and loads additional pages on request. `CustomSettingsAccount` can render the same controls with `management="{ state, labels, locale }"`. Both compositions emit `logout-all` after a successful logout. See the [app integration](using-in-an-app.md#profile-names-providers-and-sessions) for cache cleanup.

`CustomAccountProviders` displays linked identities and takes `unknownProvider` for identities without a provider name. Pass `manage` to label valid account links. `CustomProviderLogo` takes the optional provider `kind` and uses the same decorative icon in sign-in and link buttons.

## CustomAvatar

Pass a stable `accountId` and the visible name or full email as `identity`. Supply an authorized same-origin `pictureUrl` when available. Change the URL to retry a failed load. Missing and failed pictures show the first grapheme of the first and last words, or one for a single word. The ID selects the primary or secondary token pair in both themes. Check contrast again after overriding these colors.

```vue
<CustomAvatar
  :account-id="person.id"
  :identity="person.displayName || person.email"
  :picture-url="person.pictureUrl"
/>
```

The standalone image has the identity as its accessible name. Add `decorative` beside visible identity text.

## Site

How a site combines these is in [Shared parts of a site](using-in-an-app.md#shared-parts-of-a-site).

### CustomSiteHeader

A header that stays at the top. When the visitor picks a language, it stores the choice under `ui-locale` and reports the code. The app changes its route. `CustomLanguageSwitch` and `CustomHeaderControls` store nothing.

| Prop                                                                               | Type                              | Default     | Description                                                            |
| ---------------------------------------------------------------------------------- | --------------------------------- | ----------- | ---------------------------------------------------------------------- |
| `v-model`                                                                          | `string`                          | required    | Code of the active language                                            |
| `homeTo`                                                                           | `string`                          | required    | Address of the start page                                              |
| `homeLabel`                                                                        | `string`                          | required    | Accessible name of the home link, and its text without the `logo` slot |
| `docsUrl`                                                                          | `string`                          | `''`        | Address of the documentation                                           |
| `docsLabel`                                                                        | `string`                          | `''`        | Translated link text, accessible name and tooltip                      |
| `navLabel`                                                                         | `string`                          | required    | Accessible name of the navigation                                      |
| `links`                                                                            | `{ to: string; label: string }[]` | `[]`        | Pages of the site. Without one the header has no `nav` element         |
| `containerClass`                                                                   | `string`                          | `max-w-6xl` | Width of the content                                                   |
| `locales`, `languageLabel`, `themeLabel`, `lightLabel`, `darkLabel`, `systemLabel` |                                   | required    | As in `CustomHeaderControls`                                           |

The documentation link follows the home name or logo, before the default slot and page navigation. If either value is missing or blank, the header omits the link and keeps its usual layout. On narrow screens the link shows only the book icon. The controls stay on the right and can wrap when visitors enlarge text.

| Slot       | Content                                                 |
| ---------- | ------------------------------------------------------- |
| `logo`     | The inside of the home link                             |
| default    | Own content in the middle, for example a profile switch |
| `controls` | After the switches                                      |

### CustomAppVersion

`CustomAppVersion`, `CustomStructuredSiteFooter` and `CustomSiteFooter` accept an optional `version` prop. Import its type from `#ui/app-version`.

```ts
type AppVersion =
  | { kind: 'release'; value: string; label: string; releaseNotesUrl?: string }
  | { kind: 'build'; value: string; label: string }
```

By default the component renders nothing. A blank value has the same effect. Both footers put project and legal links on one line when they fit. The groups wrap first, then the links within a group. Both footers place the version after the legal links and keep the row even when only the version remains.

For a release, both `0.4.0` and `v0.4.0` appear as `v0.4.0`. The version links to `releaseNotesUrl` when supplied. If the address is blank or static-server removes the link, the version stays as text. Builds always show the original value as plain text, even for a tag such as `v0.4.0`. Supply the full translated `label` for screen readers.

```vue
<CustomAppVersion :version="{ kind: 'release', value: '0.4.0', label: 'Version 0.4.0' }" />
<CustomAppVersion :version="{ kind: 'build', value: 'dev', label: 'Development build' }" />
```

### CustomStructuredSiteFooter

The footer shows the product, documentation and source links, imprint, privacy page and terms, optional version, license sentence, then © with the current year and Simon Ostendorf. The browser updates the year if the build ran in an earlier year. Empty groups disappear. The footer has no slots or free text overrides.

| Prop                                                                         | Type                                          | Default     | Description                                                                                                            |
| ---------------------------------------------------------------------------- | --------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| `product`                                                                    | `{ name: string; line: string }`              | absent      | Name and one translated line together                                                                                  |
| `locale`                                                                     | `'de' \| 'en'`                                | required    | Language of the license sentence                                                                                       |
| `license`                                                                    | `'Apache-2.0' \| 'Elastic-2.0' \| 'reserved'` | required    | Open source, source available or all rights reserved                                                                   |
| `docsUrl`, `repositoryUrl`, `imprintUrl`, `privacyUrl`, `termsUrl`           | `string`                                      | `''`        | An empty address hides the link                                                                                        |
| `licenseUrl`                                                                 | `string`                                      | `''`        | Links the Apache or Elastic license name. The sentence stays without a link. The reserved notice ignores this address. |
| `docsLabel`, `repositoryLabel`, `imprintLabel`, `privacyLabel`, `termsLabel` | `string`                                      | required    | Translated link text                                                                                                   |
| `version`                                                                    | `AppVersion`                                  | absent      | [App version](#customappversion) after the legal links                                                                 |
| `linksLabel`, `legalLabel`                                                   | `string`                                      | required    | Accessible names for project and legal navigation                                                                      |
| `containerClass`                                                             | `string`                                      | `max-w-6xl` | Width of the content                                                                                                   |

See [Header and footer](using-in-an-app.md#3-header-and-footer) for examples with and without a product, runtime settings and migration from `CustomSiteFooter` or Duxt.

### CustomSiteFooter

The slot and copyright move to their own line when the links need more room. The footer has two navigations: one with the own pages, the repository and the documentation, one with the imprint and the privacy page. A link shows when its address is set. It works with placeholders of static-server and with addresses that arrive later. Links open in the same tab.

| Prop                                                           | Type                              | Default     | Description                                                                    |
| -------------------------------------------------------------- | --------------------------------- | ----------- | ------------------------------------------------------------------------------ |
| `copyright`                                                    | `string`                          | required    | The copyright line. It may hold another year in the browser than at build time |
| `repositoryUrl`, `docsUrl`, `imprintUrl`, `privacyUrl`         | `string`                          | `''`        | An empty address means no link                                                 |
| `repositoryLabel`, `docsLabel`, `imprintLabel`, `privacyLabel` | `string`                          | required    | Text of each link                                                              |
| `version`                                                      | `AppVersion`                      | absent      | [App version](#customappversion) after the legal links                         |
| `linksLabel`, `legalLabel`                                     | `string`                          | required    | Accessible name of each navigation                                             |
| `links`                                                        | `{ to: string; label: string }[]` | `[]`        | Own pages, such as terms                                                       |
| `containerClass`                                               | `string`                          | `max-w-6xl` | Width of the content                                                           |

The default slot is on the left above the copyright line.

## Legal pages

These components hold legal text in German and English. The text is all rights reserved, see `NOTICE`. A `locale` that starts with `de` shows German, any other shows English. The German text is the binding one.

### CustomLegalPage

The frame: the line above the heading, the `h1`, the note on the binding German text and the default slot. It shows the slot only when `operator` has its five required values. Else it shows the title and, after mounting, `missingLabel`.

| Prop           | Type               | Description                        |
| -------------- | ------------------ | ---------------------------------- |
| `title`        | `string`           | Heading of the page                |
| `locale`       | `string`           | Active language                    |
| `operator`     | `Operator \| null` | `null` while an app still loads it |
| `missingLabel` | `string`           | The sentence for a missing value   |
| `germanTo`     | `string`           | Address of the German page         |

### CustomLegalOperator

The operator, with one line for each optional value that is set.

With `kind="imprint"`, `CustomLegalOperator` automatically displays `LegalDisputeResolution` in the selected `locale` directly below the contact details. The notice states that the operator is neither obliged nor willing to take part in consumer dispute resolution proceedings.

| Prop       | Type                        | Description                                                |
| ---------- | --------------------------- | ---------------------------------------------------------- |
| `kind`     | `'imprint' \| 'controller'` | The sections of an imprint, or the block of the controller |
| `locale`   | `string`                    | Active language                                            |
| `operator` | `Operator \| null`          | The values                                                 |

### Legal blocks

The components in `app/components/legal/` have the prefix `Legal`. Each takes `locale`. Put the ones your site needs into `CustomLegalPage`.

| Component            | Sections                                                                         | Other props                                                         |
| -------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `LegalController`    | Notes, controller, storage period, legal bases, recipients                       | `operator`                                                          |
| `LegalHosting`       | Hosting on own hardware or on a rented server                                    | `selfHosting`, `hetznerHosting?`                                    |
| `LegalCloudflare`    | Delivery through Cloudflare                                                      | `cloudflare`                                                        |
| `LegalCopies`        | Copies of the database and of files at Hetzner                                   | `databaseBackupDays?`, `fileBackupDays?`, `fileLockDays?`, `files?` |
| `LegalModelProvider` | Model provider and country                                                       | `name`, `country`, `localizedCountry`, `sharedModel?`               |
| `LegalServerLogs`    | Server log files                                                                 | `selfHosting`, `hetznerHosting?`                                    |
| `LegalEncryption`    | TLS encryption                                                                   | `cloudflare?`                                                       |
| `LegalLocalStorage`  | Local storage and session storage. The default slot is before the last paragraph |                                                                     |
| `LegalRights`        | Rights of the visitor                                                            |                                                                     |
| `LegalContact`       | Inquiries by email or phone                                                      | `hetznerMail?`                                                      |

An empty string leaves out the corresponding block or paragraph. Props marked with `?` are optional. Pass the same two hosting values to `LegalHosting` and `LegalServerLogs`, because the hosting block refers to the server logs. If both values are set, the rented server takes precedence. Pass the same `cloudflare` value to `LegalCloudflare` and `LegalEncryption`, because the encryption paragraph refers to the Cloudflare block.

`LegalCopies` shows a paragraph on files only with its number of days and `files`. `files` is a plain list in the active language, such as "receipts and logos". The block has the ID `copies-at-hetzner`.

Place `LegalModelProvider` inside your model section. If users can choose a personal model, pass `shared-model` to identify the operator’s provider only for the shared model. If you omit the Boolean prop `sharedModel` or set it to `false`, the paragraph names the provider as the recipient of the data.

Both variants require four strings. `locale` selects the labels. An empty `name` omits the paragraph even if a country is set. Pass the same country for both languages in `country` or the name in the page language in `localizedCountry`. Pass an empty string for each unused value. With both empty, the paragraph ends after the provider name.

## Theme and language

### CustomThemeSwitch

One ghost icon button that opens a dropdown menu with a radio item for light, dark and system. The icon of the button is the stored choice: a sun, a moon or a monitor. System shows the monitor, never the resolved light or dark. The component sets `useColorMode().preference` of `@nuxtjs/color-mode`, and the layer stores light or dark in the local storage under the key `ui-color-mode`. Nothing is stored before the visitor chooses, and choosing system removes the entry. The layer does this at once, also on a page that forces its mode, so a reload right after the choice keeps it. A script in the head, which the layer adds, sets `data-theme-preference` on the `html` element before the first paint, so the icon is right after a reload.

| Prop          | Type      | Description                                                  |
| ------------- | --------- | ------------------------------------------------------------ |
| `label`       | `string`  | Accessible name and title of the button, for example "Theme" |
| `lightLabel`  | `string`  | Name of the light choice                                     |
| `darkLabel`   | `string`  | Name of the dark choice                                      |
| `systemLabel` | `string`  | Name of the choice that follows the system                   |
| `inline`      | `boolean` | Show all three choices as a group. Defaults to `false`.      |

In the `#appearance` slot of `CustomAccountPage` the switch always shows the group and adds the tile of its row. Its buttons wrap when visitors enlarge text.

```vue
<CustomThemeSwitch label="Theme" light-label="Light" dark-label="Dark" system-label="System" />
```

### CustomLanguageSwitch

A ghost icon button that shows only the flag of the active language, never its name or its code, and opens a dropdown menu with one radio item per language. Each item shows the flag and the name of the language. It reports the chosen code and does not navigate. The app changes its route or its locale itself. In the `#appearance` slot of `CustomAccountPage` it looks like a select and adds the tile of its row.

| Prop      | Type                               | Default  | Description                                                               |
| --------- | ---------------------------------- | -------- | ------------------------------------------------------------------------- |
| `v-model` | `string`                           | required | Code of the active language                                               |
| `label`   | `string`                           | required | Accessible name and title of the button, for example "Language: Deutsch"  |
| `locales` | `{ code: string; name: string }[]` | required | The languages, each with its code and its own name, for example `Deutsch` |

```vue
<CustomLanguageSwitch
  v-model="locale"
  label="Language: Deutsch"
  :locales="[
    { code: 'en-US', name: 'English' },
    { code: 'de-DE', name: 'Deutsch' },
  ]"
/>
```

### CustomHeaderControls

The language switch and the theme switch of a header as one group. The gap between them is fixed in the package, so a site cannot place them wrong. A header uses this group and not the two controls. With fewer than two locales it shows only the theme switch.

| Prop            | Type                               | Default  | Description                                        |
| --------------- | ---------------------------------- | -------- | -------------------------------------------------- |
| `v-model`       | `string`                           | required | Code of the active language                        |
| `locales`       | `{ code: string; name: string }[]` | required | The languages, each with its code and its own name |
| `languageLabel` | `string`                           | required | Accessible name of the language switch             |
| `themeLabel`    | `string`                           | required | Accessible name of the theme switch                |
| `lightLabel`    | `string`                           | required | Name of the light choice                           |
| `darkLabel`     | `string`                           | required | Name of the dark choice                            |
| `systemLabel`   | `string`                           | required | Name of the choice that follows the system         |

```vue
<CustomHeaderControls
  v-model="locale"
  :locales="[
    { code: 'en-US', name: 'English' },
    { code: 'de-DE', name: 'Deutsch' },
  ]"
  language-label="Language"
  theme-label="Theme"
  light-label="Light"
  dark-label="Dark"
  system-label="System"
/>
```

The controls add no inline style element and no style attribute, so they work under the content security policy of [static-server](https://github.com/ostendorf-cloud/static-server). The check `web-csp` proves it in Chromium.

### CustomLocaleFlag

A small flag for a locale code, as inline SVG. The switch uses it, and you can use it in your own menus. It holds no text. It is decoration and hidden from assistive technology, so show the name of the language next to it.

| Prop   | Type     | Description                                                                       |
| ------ | -------- | --------------------------------------------------------------------------------- |
| `code` | `string` | The locale code. `de-DE` and `en-US` have a flag, any other code shows a gray box |

```vue
<CustomLocaleFlag code="de-DE" />
```

## Status

### CustomSeverityBadge

A badge for the severity of a vulnerability. It wraps `UiBadge` and gives each level one color from the severity tokens, in light and in dark. The label comes from the default slot, so the app passes it in its own language. Color alone does not carry the meaning, so the label must name the level.

| Prop       | Type                                                  | Description                                |
| ---------- | ----------------------------------------------------- | ------------------------------------------ |
| `severity` | `'critical' \| 'high' \| 'medium' \| 'low' \| 'none'` | The level, which sets the colors. Required |
| `class`    | `HTMLAttributes['class']`                             | Optional class                             |

```vue
<CustomSeverityBadge severity="high">High</CustomSeverityBadge>
```

The colors are the tokens `--severity-<level>` and `--severity-<level>-foreground` in `tokens.css`. An app can override them in its own CSS. It should then keep a contrast of 4.5:1 between each pair, which `task check:contrast` checks for the tokens of the library.

## Navigation

### CustomBreadcrumb

Wraps `UiBreadcrumb`. The default slot takes `UiBreadcrumbList` and its parts.

| Prop    | Type                      | Description                                                          |
| ------- | ------------------------- | -------------------------------------------------------------------- |
| `label` | `string`                  | Accessible name of the navigation landmark, for example "Breadcrumb" |
| `class` | `HTMLAttributes['class']` | Optional class                                                       |

### CustomPagination

Page buttons built from the upstream pagination parts. The buttons wrap when they need more room. It has no slot.

**Deutsch.** Wenn der Platz in einer Zeile knapp wird, verteilt `CustomPagination` die Schaltflächen auf mehrere Zeilen.

| Prop            | Type                       | Default  | Description                                                 |
| --------------- | -------------------------- | -------- | ----------------------------------------------------------- |
| `v-model:page`  | `number`                   | `1`      | Current page                                                |
| `total`         | `number`                   | required | Number of items in total                                    |
| `itemsPerPage`  | `number`                   | required | Number of items on one page                                 |
| `label`         | `string`                   | required | Accessible name of the navigation, for example "Pagination" |
| `pageLabel`     | `(page: number) => string` | required | Accessible name of a page button, for example "Page 3"      |
| `previousLabel` | `string`                   | required | Text of the previous button                                 |
| `nextLabel`     | `string`                   | required | Text of the next button                                     |
| `firstLabel`    | `string`                   | required | Accessible name of the button for the first page            |
| `lastLabel`     | `string`                   | required | Accessible name of the button for the last page             |
| `ellipsisLabel` | `string`                   | required | Hidden text of the ellipsis between page numbers            |
| `showEdges`     | `boolean`                  | `false`  | Shows the buttons for the first and the last page           |
| `siblingCount`  | `number`                   | `1`      | Page buttons on each side of the current page               |
| `class`         | `HTMLAttributes['class']`  | none     | Optional class                                              |

### CustomSidebarTrigger

A button that toggles the sidebar. Use it inside `UiSidebarProvider`, because it calls `useSidebar()`.

| Prop    | Type                      | Description                                                     |
| ------- | ------------------------- | --------------------------------------------------------------- |
| `label` | `string`                  | Accessible name of the button, for example "Toggle the sidebar" |
| `class` | `HTMLAttributes['class']` | Optional class                                                  |

### CustomSidebarRail

Wraps `UiSidebarRail`. The prop `label` sets its accessible name and its title, for example "Toggle the sidebar".

## Dialogs and sheets

### CustomExpandablePicture

Copy the four `footer-light-*` and `footer-dark-*` PNG files from `.playground/public/` into your app’s `public/` directory. Put the picture inside a card.

```vue
<template>
  <UiCard class="p-6">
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
</template>
```

Pass positive numbers for the preview’s pixel `width` and `height`. The button fills the available width and reserves that ratio before hydration. Use the same dimensions for both previews.

Pass strings for the other props. Translate `alt` for both images, `openLabel` for the button and dialog title, and `closeLabel` for the close button.

Use local public paths for `previewSrc` and `fullSrc`. The component adds the app base once. Under `/app/`, `shot.png`, `/shot.png` and `/app/shot.png` all load `/app/shot.png`. Omit schemes, network paths, backslashes, whitespace, query strings, fragments and parent directory segments. The component rejects encoded separators and encoded dots too.

After mount the preview follows the active site theme. In dark mode, optional `previewDarkSrc` and `fullDarkSrc` each fall back to their own default. The browser requests the full image only when you click the preview or press Enter or Space on it. The image scales to fit the viewport. Tab stays inside the dialog. Press Escape or use the close button to return focus to the preview.

### CustomDialogContent, CustomDialogScrollContent and CustomSheetContent

They replace `UiDialogContent`, `UiDialogScrollContent` and `UiSheetContent`. Each hides the upstream close button and draws one with the label you pass. The default slot is the content. Every prop of the Reka UI `DialogContent` passes through, and so do its events: `escapeKeyDown`, `pointerDownOutside`, `focusOutside`, `interactOutside`, `openAutoFocus` and `closeAutoFocus`.

| Prop         | Type                                     | Default   | Description                                              |
| ------------ | ---------------------------------------- | --------- | -------------------------------------------------------- |
| `closeLabel` | `string`                                 | required  | Accessible name of the close button, for example "Close" |
| `class`      | `HTMLAttributes['class']`                | none      | Optional class                                           |
| `side`       | `'top' \| 'right' \| 'bottom' \| 'left'` | `'right'` | Edge of the sheet. Only `CustomSheetContent`             |

```vue
<UiDialog>
  <UiDialogTrigger as-child><UiButton>Open</UiButton></UiDialogTrigger>
  <CustomDialogContent close-label="Close">
    <UiDialogHeader>
      <UiDialogTitle>Title</UiDialogTitle>
      <UiDialogDescription>Description</UiDialogDescription>
    </UiDialogHeader>
  </CustomDialogContent>
</UiDialog>
```

### CustomDialogClose

A ghost icon button in the top right corner that closes the dialog. The dialog contents above use it. Use it alone in a custom dialog layout.

| Prop    | Type     | Description                                        |
| ------- | -------- | -------------------------------------------------- |
| `label` | `string` | Accessible name of the button, for example "Close" |

### CustomDialogFooter

Wraps `UiDialogFooter`. The default slot takes the action buttons. The close button comes before them: left of the actions on a wide screen, below them on a phone.

| Prop         | Type                      | Description                                                                                           |
| ------------ | ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `closeLabel` | `string`                  | Optional. Text of an outline button that closes the dialog. Without it the footer has no close button |
| `class`      | `HTMLAttributes['class']` | Optional class                                                                                        |

### CustomCommandDialog

A command palette in a dialog. The dialog has a hidden title and a hidden description for screen readers. The default slot sits inside `UiCommand` and takes `UiCommandInput`, `UiCommandList` and their parts. It receives the slot props of `UiDialog`. The props `open`, `defaultOpen` and `modal` of the Reka UI dialog root pass through, and the event `update:open` reports changes, so `v-model:open` works.

| Prop          | Type     | Description                                              |
| ------------- | -------- | -------------------------------------------------------- |
| `title`       | `string` | Hidden title, for example "Command palette"              |
| `description` | `string` | Hidden description                                       |
| `closeLabel`  | `string` | Accessible name of the close button, for example "Close" |

## Carousel

`CustomCarousel` wraps `UiCarousel` and the other three wrap its parts. Put `CustomCarouselItem` elements in a `UiCarouselContent`.

| Component                | Prop              | Description                                                       |
| ------------------------ | ----------------- | ----------------------------------------------------------------- |
| `CustomCarousel`         | `roleDescription` | Role description that screen readers read, for example "carousel" |
| `CustomCarouselItem`     | `roleDescription` | Role description of one slide, for example "slide"                |
| `CustomCarouselPrevious` | `label`           | Accessible name of the button, for example "Previous slide"       |
| `CustomCarouselNext`     | `label`           | Accessible name of the button, for example "Next slide"           |

The props `opts`, `plugins`, `orientation` and `class` of `UiCarousel` pass through to `CustomCarousel`, and so does its event `init-api`. Its default slot receives `canScrollNext`, `canScrollPrev`, `carouselApi`, `carouselRef`, `orientation`, `scrollNext` and `scrollPrev`.

```vue
<CustomCarousel role-description="carousel">
  <UiCarouselContent>
    <CustomCarouselItem role-description="slide">One</CustomCarouselItem>
    <CustomCarouselItem role-description="slide">Two</CustomCarouselItem>
  </UiCarouselContent>
  <CustomCarouselPrevious label="Previous slide" />
  <CustomCarouselNext label="Next slide" />
</CustomCarousel>
```

## Conversation

| Component                       | Prop    | Description                                                                                          |
| ------------------------------- | ------- | ---------------------------------------------------------------------------------------------------- |
| `CustomMessageScrollerViewport` | `label` | Accessible name of the scrolling region, for example "Messages". The default slot holds the messages |
| `CustomMessageScrollerButton`   | `label` | Accessible name of the button, for example "Scroll to the end"                                       |

The props of `UiMessageScrollerButton` pass through to `CustomMessageScrollerButton`. `direction` is `'start'` or `'end'` and defaults to `'end'`.

## Questionnaire

Each component wraps the upstream part of the same name and renders its `label` as the text. The props of the upstream part pass through.

| Component                     | Prop     | Description                                                                                                                                 |
| ----------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `CustomQuestionnairePrevious` | `label`  | Text of the button, for example "Previous"                                                                                                  |
| `CustomQuestionnaireNext`     | `label`  | Text of the button, for example "Next"                                                                                                      |
| `CustomQuestionnaireSkip`     | `label`  | Text of the button, for example "Skip"                                                                                                      |
| `CustomQuestionnaireSubmit`   | `label`  | Text of the button, for example "Submit"                                                                                                    |
| `CustomQuestionnaireProgress` | `label`  | Accessible name of the progress, for example "Progress"                                                                                     |
| `CustomQuestionnaireProgress` | `format` | `(current: number, total: number) => string`. Builds the text, for example "Question 1 of 2". It sets the visible text and `aria-valuetext` |

## Status

### CustomSpinner

| Prop    | Type                      | Description                                           |
| ------- | ------------------------- | ----------------------------------------------------- |
| `label` | `string`                  | Accessible name of the spinner, for example "Loading" |
| `class` | `HTMLAttributes['class']` | Optional class                                        |

## CustomPageFrame

Place one frame inside the shell’s main region and give the main region the space beside the app sidebar. The shell supplies the outer padding. Use the `header` slot for the page heading and actions and the default slot for the content.

| Kind       | Layout                                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `full`     | Centered content up to 1280 pixels wide.                                                                                                            |
| `split`    | Centered content up to 1280 pixels wide with an optional `aside` for a summary, preview or detail. The aside follows the content on narrow screens. |
| `settings` | Centered content up to 880 pixels wide. The optional `aside` sits above the content. Settings and account pages use this frame.                     |
| `reading`  | A centered column for running text.                                                                                                                 |

The split frame adapts to the available space inside the shell. To override the frame limit, pass a maximum-width class such as `max-w-5xl` to `CustomPageFrame`. Size individual controls for their content. For example, wrap a short form in `max-w-md` while its preview uses the space alongside it.

## CustomSettingsPage

Place one page inside the shell’s main region. It supplies the heading and shows an optional `description`. Pass `labels` from `settingsLabels['en-US']` or `settingsLabels['de-DE']` and an array of `SettingsGroup` from `#ui/settings`. Each group has a stable string `id`, a translated `label` and an ordered `cards` array of page-unique fragment IDs. Use URL-safe IDs that also work as slot names. Reserve `empty` for the empty state. Pass `cardLabels` keyed by ID for translated permalink names. Standard cards use their titles by default. Other names fall back to the ID.

Only supply available cards. Empty groups disappear. General (`general`) starts with `account`, `appearance`, `notifications`. App groups follow in input order, then `ai`, then `data` with `export` before `delete`. One group needs no navigation. Set `loading` while checking access or pass a translated `error` on failure. Handle `retry` for errors and the default empty state, or supply an `empty` slot with a next action.

Use one named slot per card. A visible fragment wins over a single valid `tab` query value, followed by the first available group. The page leaves the URL intact as availability changes. `settingsLink(route, groupId, cardId?)` keeps the path and other query values and clears the fragment without a card. A fragment inside a card does not select its group, so add `tab` to such a link. See the [app example](using-in-an-app.md#settings-page).

The group links sit above the cards. An accent underline marks the current group, which the link exposes with `aria-current="page"`. Use Tab to move between links and Enter to open a group. The row scrolls horizontally when the links exceed its width.

### Settings cards

`CustomSettingsCard` places the title and description above the full-width card body. Put the label and explanation in the default slot of `CustomSettingsRow` and the controls in its `control` slot. The control slot can hold a switch and an amount field. Give each control its own accessible label and wrap consecutive rows in a `divide-y` container for separators.

| Component                     | Inputs and actions                                                                                                                                                                                                                                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CustomSettingsCard`          | Pass a `title`, optional `description` and default slot for the body. The page supplies the fragment and link.                                                                                                                                                                                                                        |
| `CustomSettingsAccount`       | Supply `displayName` and optional `email`. An empty value leaves out its line. The default slot can hold more details, profile actions or one `CustomProfileEditor`. If `CustomAccounts` already contains the editor, use that composition once.                                                                                      |
| `CustomSettingsAppearance`    | Supply `locales` with code and native name and bind `locale`. Route on `update:locale`. The theme switch uses the layer’s color mode storage.                                                                                                                                                                                         |
| `CustomSettingsNotifications` | Supply `available`, browser `permission` and `modelValue`. Handle `update:modelValue` and update the value after success. For another reason to disable the switch, such as an app that must be installed first, set `available` to false and replace `labels.unsupported`. Add device or category controls through the default slot. |
| `CustomSettingsExport`        | Pass `actions`, each with `id`, `label` and `description`. Handle `export` with the selected ID. Include product warnings in the description. For a direct download link, put your own link in a `CustomSettingsCard`.                                                                                                                |
| `CustomSettingsDelete`        | Explain `consequences`. Open a confirmation dialog on `review`, or replace the trigger with your existing proof flow in the default slot.                                                                                                                                                                                             |

Notifications, deletion and each export action accept a boolean `pending` and translated `success` or `error` strings. Set pending immediately and guard repeated requests in the handler. Keep input on failure. A custom trigger must respect pending too.

## User menu and sign-in

`CustomUserMenu` takes the active locale through `v-model`, the list of locales, `account-id`, `name`, an optional `picture-url`, `labels` of type `UserMenuLabels` and an optional `settings-to`. Its default slot holds extra menu items. Handle `sign-out` in the app. Use the default inside a sidebar provider or choose `variant="button"` for an avatar trigger. Inside `CustomSettingsPage`, `CustomAccounts` starts with its heading and fills the card. Use Appearance for language and the app’s user menu for sign-out. Outside settings, pass an empty list of locales when the app’s menu handles language.

Pass `account-navigation` with `accountTo`, `settingsTo` and the translated account `label` to show separate links for Your account and Settings. Set `accountDescription` and `settingsDescription` on that object to add translated text below the corresponding links, for example “Profile, sign-in, devices, data” and “AI, notifications, app options”. Both are optional strings. If you omit a description, its link has one line.

`CustomLanguageOptions` and `CustomThemeOptions` are the radio groups used by both the menu and the switches. Language takes the same model and locales as the menu. Theme takes light, dark and system labels. Set `show-name` on either switch to display the active choice as in settings.

`CustomSignInButtons` takes providers with an id, name and optional kind, a label such as `Sign in with {provider}`, and a disabled flag. Pass `passkey-label` and `mail-request-label` to show these methods before the providers. Listen for `passkey`, `mail-request` and `choose` with the provider id. The buttons can sit inside a form without submitting it. Apple, iCloud, Google, Microsoft, GitHub and Keycloak use local logos. Other providers use a key. In account labels, `provider` accepts the same placeholder. Without it the button appends the name.

**Deutsch.** Mit `passkey-label` und `mail-request-label` zeigst du die Schaltflächen für Passkey und Anmeldelink vor den Anbietern an. Reagiere auf `passkey`, `mail-request` und `choose` mit der Anbieter-ID. Die Schaltflächen senden kein Formular ab. Apple und iCloud verwenden das Apple-Logo.

## Account deletion

With `labels.accountDeletion`, CustomAccounts displays CustomAccountDeletion. Supply `deletion.consequences` and optionally `deletion.blocked` for the reason the action is unavailable. The default consequences are `labels.warning`. Use the `deletion-export` slot for an export action. After a request by email, the card shows the address and a button that withdraws the request. The account stays active until the person confirms on the page behind the link.

Passing a shared `state` to CustomAccounts leaves the deletion card and dialog to the caller. Place CustomAccountDeletion in the `delete` slot with the same state, labels, locale, consequences and optional blocked reason. Its `export` slot accepts the app's export buttons. General places delete after all app cards. Data retains export and delete in that order.

CustomAccountDeletionPage takes config, labels with accountDeletion, consequences and an optional link. It previews the account before enabling confirmation and emits `deleted` on acceptance. On mobile it waits for host sign-out to succeed. If sign-out fails, the page keeps the acceptance visible and shows `accountDeletion.cleanupFailed` or the generic error. See [account deletion](using-in-an-app.md#account-deletion).

## Mobile accounts and legal text

Pass `{ mount: '/auth', csrfCookie: 'csrf' }` to CustomAccounts on the web. For a phone pass `{ mount: chosenHttpsMount, fetch: hostFetch, mobile: { signal, signIn, verify, signOut } }`. Bind the host to one absolute HTTPS mount, without user information, escapes, query or fragment. Check the origin and path before adding credentials, omit cookies and refuse redirects. The host owns authentication, fresh proof, refresh and cancellation. Abort and remount when changing servers. Connect the mobile user menu to `state.signOut()`. Revoke when online and always erase local state, including on accepted deletion.

In the CustomLegalPage slot use `<p>{{ mobilePrivacy[locale].push }}</p>` for APNs. Import from `#ui/legal/text` and choose `de-DE` or `en-US`. Select `distribution`, `unlock` and `cache` independently. See [the host contract and My Wishes handoff](using-in-an-app.md#accounts-on-a-chosen-server).
