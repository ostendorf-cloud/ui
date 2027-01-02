# Use the library in an app

## Get the package

The package is published to npmjs.com and to GitHub Packages under the scope `@ostendorf-cloud`, with the same version on both.

From npmjs.com, add the package. The install needs no token and no `.npmrc`. Each version on npmjs.com carries a provenance statement that links it to the release workflow and the commit:

```sh
pnpm add @ostendorf-cloud/ui
```

If pnpm stops because it ignored the esbuild build script, run `pnpm approve-builds esbuild`. Then run `pnpm add @ostendorf-cloud/ui` again.

**Deutsch.** Wenn pnpm die Installation abbricht, weil es das Build-Skript von esbuild ignoriert hat, gib das Skript mit `pnpm approve-builds esbuild` frei. Führe danach `pnpm add @ostendorf-cloud/ui` erneut aus.

The rest of this section is for GitHub Packages, which asks for a token on every install. The app maps the scope to the registry in its own `.npmrc`. The file holds no credential:

```ini
@ostendorf-cloud:registry=https://npm.pkg.github.com
```

pnpm does not expand environment variables in credential keys of a repository `.npmrc`. It ignores such a line and warns, because a repository could otherwise send the token of a build to another registry. The token has to come from outside the repository, in one of the ways that pnpm supports, see [pnpm.io/npmrc](https://pnpm.io/npmrc). The token needs the `read:packages` scope.

- On a machine of a person, save the token to the user configuration of pnpm. It stays out of the repository:

  ```sh
  pnpm config set //npm.pkg.github.com/:_authToken "$TOKEN"
  ```

- In GitHub Actions, run the same command in a step before the install, with the token from the environment of the job. Give the job `packages: read`:

  ```yaml
  - run: pnpm config set //npm.pkg.github.com/:_authToken "$NODE_AUTH_TOKEN"
    env:
      NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
  ```

- In a container build, pass the token as a build secret and give it to the install command only, through an environment variable named after the key. This keeps it out of the image:

  ```sh
  env "pnpm_config_//npm.pkg.github.com/:_authToken=$(cat /run/secrets/npm_token)" pnpm install
  ```

Then add the package:

```sh
pnpm add @ostendorf-cloud/ui
```

## Extend the layer

The library is a Nuxt layer. An app extends it:

```ts
export default defineNuxtConfig({
  extends: ['@ostendorf-cloud/ui'],
})
```

- The app needs `typescript` as a dependency, because Vue resolves the prop types of the components with it.
- The upstream components are available as `UiButton`, `UiCard` and so on. The own components are available as `CustomThemeSwitch` and so on. Pass every label as a prop. A header places the language switch and the theme switch with `CustomHeaderControls`, not as two separate controls. If the app wraps the theme switch in `ClientOnly` with a fallback of a fixed width, the fallback is one icon button now (`size-9`).
- The layer loads Tailwind 4 and scans its own components, so the app needs no extra source rule for the library.
- The app sets its brand by overriding the CSS variables of the tokens in its own CSS, loaded after the layer. It never changes a component. The tokens are in `app/assets/css/tokens.css`.
- Colors are semantic variables with a light and a dark value. The theme is set by `@nuxtjs/color-mode` with the class `dark` on the `html` element. The layer configures it and stores the color mode only after the visitor chose light or dark, so the app sets no `colorMode` options, also not `persistOnLoad`.

`UiTooltip` needs a `UiTooltipProvider` above it. Without one, the page fails with error 500 and the message "Injection `Symbol(reka-ui…:TooltipProviderContext)` not found". Put the provider once around the content of the app in `app.vue`:

```vue
<template>
  <UiTooltipProvider>
    <NuxtPage />
  </UiTooltipProvider>
</template>
```

`UiSidebarProvider` brings its own provider, so tooltips inside it work without this one.

## Typeface

The layer uses Inter, with a variable weight from 100 to 900. The app serves the Latin and Latin Extended font files from its own origin. The layer starts loading Latin before rendering the app. The browser requests Latin Extended when the page uses characters from that subset. While Inter loads, a metric-adjusted Arial face reduces movement during the swap. Tables use equal-width digits.

To keep your own typeface, set `--ui-font-sans` on `:root` in your global stylesheet after the layer CSS. The browser then uses your stack and skips the Inter requests. The static-server policy already allows these fonts through `font-src 'self'`.

The font uses the [SIL Open Font License 1.1](../licenses/Inter-OFL-1.1.txt). See also the [German guide](de/schrift.md).

## Accounts

Mount accounts-go v0.4.0 at a path on the app's HTTPS origin. For example, a mount of `/auth` places the public methods read at `/auth/v1/sign-in-methods`. Set `csrfCookie` to the readable CSRF cookie name configured in the handler. The client reads it again for each protected write and copies the value to `X-CSRF-Token`. The browser manages the HttpOnly session cookie.

1. Add [CustomAccounts](custom-components.md#customaccounts) to the app shell. Import the configuration and label types from `#ui/accounts`. Translate every label and map Problem codes in `labels.problems`. Keep secrets out of logs, storage and server-rendered state.
2. Match `actions` to the app's deletion, API key, authenticator setup and confirmation mail settings. Omitted entries default to true. The public and account methods reads determine the remaining choices, including provider IDs and removable identities.
3. Set up [provider redirects](#provider-redirects) for sign-in, signup, linking and verification.
4. On the mail landing page, get the router with `const router = useRouter()` in setup. In `onMounted`, call `await takeMailLink(router, 'reset')` or `await takeMailLink(router, 'confirmEmail')` from `#ui/accounts`. The helper removes the fragment through Vue Router and keeps the path and query. If the fragment is absent or navigation fails, the helper returns `undefined`. Mount `CustomAccounts` with the returned `mail` value after the call finishes. Keep third-party scripts off this page.
5. Handle `navigate` and `locale` in the router. For a route without a language, call `preferredLocale(['en-US', 'de-DE'], 'en-US')` from `#ui/locale`. It checks the stored choice, browser languages and default in order. If storage is blocked, the localized route still carries the choice. Alert Board, Solobill and Inbox Agent each retire their previous language cookie in their own app migration.

For profile editing, pass the translated `labels.editor` group in every locale. Omit it to skip all profile requests. Use `account` for session changes and `profile` to refresh the same person's identity in the app. Clear the saved identity on sign-out. The profile read supplies the account ID and picture version. Keep the mounted path `/auth/v1/accounts/{account_id}/pictures/{picture_version}` on the same origin and send cookies so accounts-go can check access even on cache hits. With an injected `fetch`, the client reads the JPEG through that transport and supplies an in-memory data URL. Keep pictures out of persistent app storage.

Names accept 1 to 100 Unicode code points after trimming and reject control characters. Use Clear to remove a saved name. Choose a JPEG, PNG or static WebP up to 5 MiB, 8192 pixels per side and 16 million pixels overall. A JPEG can have up to 32 scans. The panel uploads the preview as a 256 by 256 JPEG with the current CSRF header.

For a separate layout, call `useAccounts(config, () => labels.value, () => actions.value)` once in setup and share the returned state in that app. It loads on mount. Bind `choices` to the action list, call `choose` with the selected command, then `submit` or `dismiss`. Use `reload` after an external session change. Password change, sign-out and accepted deletion clear the account. After a password reset, the panel reloads the session because the link can belong to another account. The lower-level `accountClient(config)` supplies typed HTTP operations without the panel's action guards.

### Profile names, providers and sessions

Use accounts-go v0.8.0 or later for these controls. For a display-name-only editor, keep your existing `labels.editor`. Add localized `labels.editor.names` to show separate first and last name inputs. The display name, joined first and last names, and full email are used in that order. The editor keeps each field independent. A call such as `state.saveProfile({ firstName: 'Ada', lastName: null })` saves the first name, clears the last name and preserves the display name.

Set `labels.manageProvider` to a translated label such as `Manage {provider} account`. The app shows links from the signed-in account's linked identities when accounts-go supplies a valid HTTPS account destination. Local credential actions remain available alongside these links.

Pass the translated `labels.sessions` group and the current locale to show the browser session list and its logout confirmation. Times use the browser's time zone. Share the same `useAccounts` state with `CustomSettingsAccount` through its `management` prop when you place the controls in a settings card. Render the controls in one place. Both compositions emit `logout-all` after the server ends all app sessions. Clear cached account-scoped data and update the app shell in the handler. For your own controls, `state.sessions.load()` reads one page at a time and `await state.logoutAll()` returns true on success.

```vue
<CustomSettingsAccount
  :labels="settingsLabels"
  :display-name="displayName"
  :email="state.snapshot?.account?.email"
  :management="{ state, labels: accountLabels, locale }"
  @logout-all="clearAccountCache"
/>
```

See the [English and German demo labels](../.playground/app/accounts/labels.ts) and the [German guide](de/kontoverwaltung.md).

### Account deletion

Upgrade the UI first. Add `labels.accountDeletion`, translated consequences, and a dedicated link route. Then upgrade accounts-go to v0.6.0 with deletion enabled. The card stays hidden until the server reports its mode. Deletion without this label group is deprecated and will be removed no earlier than the minor release after this feature ships. An older panel using this UI still keeps the session when the server queues a link.

Pass the same labels and `deletion` prop on the provider landing page. Map refusal reasons such as `last_owner` in `labels.problems`. Keep the account active until the server accepts deletion. An outstanding request can be withdrawn. The status has no expiry date in v0.6.0.

#### Delete an account without a password

People who sign in by email link or through their organization can have no password, passkey or linked provider to confirm with. With accounts-go v0.10.0 or later they can still request the deletion email. Upgrade every server replica first. An older server answers 400 `invalid`, and the account stays as it is.

1. The panel checks the loaded account. A password, a passkey or a linked provider that you offer always has to be confirmed first. This also holds when there is only one of them.
2. Without any of them, and only while deletion is confirmed by email, **Send link** posts `{}` once. The server checks that the sign-in is recent, ten minutes by default.
3. The link disables the account after the person confirms on your deletion page. Until then the session stays valid and the request can be withdrawn.

If the sign-in is too old, the server answers 403 `fresh_authentication_required` and the dialog offers **Sign in again**. The button ends the current session, or calls `mobile.signOut` on a phone. Show your sign-in page when the `account` event reports no account. After signing in, the person opens the deletion again and requests the link. The panel never repeats the request itself.

`accountConfirmationLabels` contains the texts for this dialog. If you keep your own copy of `labels.confirmation`, add `signInAgain` and `signInAgainText`. Without them the dialog uses `labels.login` and `labels.problems.fresh_authentication_required`.

Here the app supplies its translated account labels, mount configuration and export action.

```vue
<script setup lang="ts">
import {
  accountDeletionLabels,
  useAccounts,
  type AccountConfig,
  type AccountLabels,
} from '#ui/accounts'
import { settingsLabels } from '#ui/settings'
const props = defineProps<{ config: AccountConfig; labels: AccountLabels; consequences: string }>()
const emit = defineEmits<{ export: [] }>()
const locale = 'en-US'
const labels = computed(() => ({ ...props.labels, accountDeletion: accountDeletionLabels[locale] }))
const state = useAccounts(props.config, () => labels.value)
const settings = settingsLabels[locale]
const groups = [{ id: 'general', label: settings.general, cards: ['account', 'delete'] }]
</script>
<template>
  <CustomSettingsPage :labels="settings" :groups="groups">
    <template #account>
      <CustomAccounts
        :config="config"
        :labels="labels"
        :state="state"
        :locale="locale"
        :locales="[]"
      />
    </template>
    <template #delete>
      <CustomAccountDeletion
        :state="state"
        :labels="labels"
        :locale="locale"
        :consequences="consequences"
      >
        <template #export
          ><UiButton type="button" @click="emit('export')">{{
            settings.export
          }}</UiButton></template
        >
      </CustomAccountDeletion>
    </template>
  </CustomSettingsPage>
</template>
```

On the dedicated route, keep analytics and third-party scripts off the page. In setup get `const router = useRouter()`. On mount call `const link = await takeMailLink(router, 'deletion')` before rendering `CustomAccountDeletionPage` with that link, the configuration, labels and consequences. Release the caller's reference after mount. On `deleted`, clear cached data for the deleted account and reload the current session. Another person may be signed in on this device. See the [demo route](../.playground/app/pages/account-deletion.vue).

### Invitations and email sign-in

Use accounts-go v0.4.0 for these features. Supply `labels.access` and `labels.invitations` in each language. See the [English and German labels](../.playground/app/accounts/labels.ts). The panel reads `email_sign_in` and `signup_mode` from the server. Existing accounts can sign in even when registration is closed. Email requests always show the same inbox notice. An unusable link needs a new request.

Choose separate landing routes for sign-in and invitations. On each route, wait for the router in the browser as in step 4. Use `takeMailLink(router, 'mailLogin')` for email sign-in and `takeMailLink(router, 'invitation')` for invitations. If the helper returns `undefined`, show the localized invalid link message. Pass a valid result to one new panel as `mail`. Remount when the route, link, mount or session context changes. Never use a secret as a component key. Keep analytics off these routes.

Opening a link removes the fragment and leaves redemption to the user. An invitation preview can ask for independent confirmation. The second page uses the same invitation route with a `#confirmation=` fragment. Copy the code back to the original tab. The server checks the address. Supply a localized `destination` for the app or team.

Password signup accepts the invitation with account creation. For provider or email sign-in, the panel sends `invited_signup` at the start. Keep the invitation labels on the provider return, destination and email landing panels. After sign-in the panel previews the invitation with an empty body in the new session. Existing users click to accept. Email sign-in can require an authenticator or recovery code. A passkey is a separate sign-in method.

Pass `manager` only while the app permits management. For example, give an authorized issuer the following choices, with translated public purposes.

```ts
import type { InvitationManager } from '#ui/accounts'

const manager: InvitationManager = {
  inviter: 'Alex',
  choices: [
    { purpose: t('team.join'), payload: { team: team.id } },
    { purpose: t('project.read'), payload: { project: project.id } },
  ],
}
```

The server authorizes each operation and validates the payload. Remove the prop when access ends. The panel sends a local expiry as UTC and leaves the use limit at one. Only a link for hand delivery appears on screen. The server delivers addressed invitations by email.

### Invitations for a scope

Use accounts-go v0.5.0 or later. Older servers ignore the scope when listing invitations and show the signed-in person's own invitations. Check access to `Scope` in `Authorize` before enabling `InvitationConfig.Scoped`. With scopes disabled, the server returns 403.

For example, let a team member list and revoke invitations for team 7. Pass the panel's usual props through `accountProps`. The app checks the server's `unknown` payload before it displays a role.

```vue
<script setup lang="ts">
import type { InvitationManager } from '#ui/accounts'

const manager: InvitationManager = {
  inviter: 'Alex',
  scope: 'team-7',
  create: false,
  revoke: true,
  choices: [],
}

function role(payload: unknown) {
  if (!payload || typeof payload !== 'object' || !('role' in payload)) return
  if (payload.role === 'member') return t('roles.member')
  if (payload.role === 'admin') return t('roles.admin')
}
</script>

<template>
  <CustomAccounts v-bind="accountProps" :manager="manager">
    <template #invitation="{ invitation }">
      <span>{{ role(invitation.payload) }}</span>
    </template>
  </CustomAccounts>
</template>
```

Both flags default to true and only hide controls. The server checks each action. If someone may list invitations but cannot create them, set `create: false`. A permission denial clears the list. Omit `scope` for personal invitations. The server rejects an empty scope.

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

### Provider redirects

Use [CustomSignIn](custom-components.md#customsignin) on a dedicated page or pass `signIn` to `CustomAccounts`. Share one `useAccounts` state. The app supplies the logo slot, localized heading, divider, account labels, legal links and one language switch.

Configure a canonical path without a final slash except for `/`. In guards, compare the external pathname including the router base before any session redirect. A directory server can append one slash. Root matches only root.

```ts
import { matchesProviderReturnPath } from '#ui/accounts'

export default defineNuxtRouteMiddleware((to) => {
  const pathname = new URL(useRouter().resolve(to).href, useRequestURL()).pathname
  if (matchesProviderReturnPath(pathname, '/account/return')) return
  return checkSession(to)
})
```

Inbox Agent, Cashflut and Wishlist need to replace their exact guard comparisons when adopting this version. Keep the configured path unchanged. During redemption show a localized waiting message. Pass the result once, wait for the account and destination, and start fresh on failure. Never replay a challenge or a completed write.

Keep the registered callback at `https://example.com/auth/v1/oidc/{provider}/callback`. The accounts-go handler receives GET or Apple's form POST. Enable `WithOIDCReturn("/account/return")` after `WithOIDC` with a store that implements `OIDCReturnStore`. Serve the app at that fixed path, including any external base prefix. Exempt it from session redirects so a signed-out person can finish signing in. Keep provider parameters out of app routes and logs.

The `authorization_url` must use HTTPS. HTTP is accepted only when the page and the provider are both on `localhost`, `127.0.0.1` or `[::1]`, for example with a local provider stub. This also applies before `config.authorize` is called.

In the browser, await `takeProviderReturn` before mounting the panel or loading third-party scripts. Keep the landing page free of analytics. Reserve it for provider returns, separate from mail links. The helper waits for the router, clears query and fragment, then redeems the tab's attempt once using the browser's HttpOnly cookie. It returns `undefined` elsewhere. Keep the result in memory and give it to one panel.

```vue
<script setup lang="ts">
import { takeProviderReturn, type ProviderReturn } from '#ui/accounts'

const config = {
  mount: '/auth',
  csrfCookie: '__Host-example-csrf',
  providerReturnPath: '/account/return',
  returnTo: '/reports',
}
const router = useRouter()
const ready = ref(false)
const providerReturn = shallowRef<ProviderReturn>()
onMounted(async () => {
  providerReturn.value = await takeProviderReturn(router, config)
  ready.value = true
})
</script>
<template>
  <CustomAccounts
    v-if="ready"
    :config="config"
    :provider-return="providerReturn"
    :labels="labels"
    :locale="locale"
    :locales="locales"
    @account="updateSession"
  />
</template>
```

For a custom layout, mount a child after the same preparation. In its setup, pass the result as the fifth argument.

```ts
import { useAccounts } from '#ui/accounts'

const state = useAccounts(
  props.config,
  () => props.labels,
  () => props.actions,
  props.mail,
  props.providerReturn,
)
```

Use a clean root-relative `returnTo` for a guarded page. The default is the originating pathname. Both paths reject encoded slashes (`%2f`), backslashes (`%5c`) and percent signs (`%25`). If the current path contains one, set `returnTo` to a clean path. Query and fragment are discarded. Keep secrets out of path segments. The panel replaces the landing route after completion or dismissal. Allow your usual session guards to run on the destination. Refresh your session when the panel emits `account`.

The provider asks for consent. A refusal uses `canceled`. Translate `oidc_stale` and `oidc_failed` in `labels.problems` and offer a fresh start. Redeem within one minute of verification and five minutes of starting. Reloading loses pending challenges. Finish sign-in with an authenticator or recovery code. For a sensitive action, check the target and confirm after returning. Enter the new password and any required authenticator or recovery code on that final submission. The panel discards values when switching to provider verification. Linking may take a second trip to the provider. Keep the panel mounted through any one-time display.

A supplied `config.authorize(url)` takes precedence. The app owns navigation and returns the direct backend callback as a `Promise<Response>`. Preserve the status and body, including a 202 challenge or empty 204 for linking. Reject cancellation with an `AbortError`.

## Confirm an app action

To create an API key, pass `create_api_key` to `useIdentityConfirmation`. The first call to `send` gets an empty proof. If the server returns `fresh_authentication_required`, the dialog lists the available methods. After confirmation the same function gets the proof. A passkey may require another attempt with a code. Let the server check the scope, account and proof on every request.

Use the same account configuration and translated `AccountLabels` on both pages. The examples import them from your app's `~/accounts` module. Set `config.providerReturnPath` to `/account/return` and follow [Provider redirects](#provider-redirects). Set `labels.confirmation` to a copy of `accountConfirmationLabels[locale]`. You can replace `labels.confirmation.text` with a sentence about your action.

### Action page

Save this component as `pages/keys.vue`. Keep a copy of the submitted values so edits during confirmation cannot change the request.

```vue
<script setup lang="ts">
import {
  accountClient,
  accountHeader,
  useIdentityConfirmation,
  type ProviderResume,
} from '#ui/accounts'
import { problemText } from '#ui/accounts/actions'
import { config, labels } from '~/accounts'

const props = defineProps<{ resume?: ProviderResume }>()
const { state, run } = useIdentityConfirmation(config, {
  operation: 'create_api_key',
  resume: props.resume,
})
const name = ref(props.resume?.input.name ?? '')
const scope = ref(props.resume?.input.scope ?? '')
const message = ref('')
const secret = ref('')
const busy = ref(false)

async function create() {
  const input = { name: name.value, scope: scope.value }
  busy.value = true
  message.value = ''
  try {
    const api = accountClient(config)
    secret.value = await run(
      async (proof) => {
        const { data } = await api.POST('/v1/accounts/current/api-keys', {
          params: { header: accountHeader(config) },
          body: { ...input, ...proof },
        })
        return data!.secret
      },
      { input },
    )
  } catch (error) {
    message.value = problemText(labels, error)
  } finally {
    busy.value = false
  }
}
onMounted(() => {
  if (props.resume) void create()
})
</script>
<template>
  <form v-if="!secret" @submit.prevent="create">
    <UiInput v-model="name" :aria-label="labels.name" required />
    <UiInput v-model="scope" :aria-label="labels.scope" required />
    <UiButton type="submit" :disabled="busy">{{ labels.create_api_key }}</UiButton>
  </form>
  <div v-else>
    <p>{{ labels.secret }}</p>
    <code>{{ secret }}</code>
    <UiButton @click="secret = ''">{{ labels.dismiss }}</UiButton>
  </div>
  <p role="status">{{ message }}</p>
  <CustomIdentityConfirmation :state="state" :labels="labels" />
</template>
```

**Keep secrets out of `input`.** The provider redirect writes it to session storage in this tab. Use a flat object with string values and at most 2048 bytes of UTF-8 JSON. The keys `__proto__`, `prototype` and `constructor` are reserved. Omit `input` for an action with no fields. Treat restored values as untrusted.

### Return page

Save this page as `pages/account/return.vue`. Read `resume` once into a `shallowRef`. Mount the action only after that read. The first run checks the operation, expiry and signed-in account before sending the proof. It skips the empty attempt. Reloading loses the proof. If your app has several actions, select the component by operation and check the expected destination.

```vue
<script setup lang="ts">
import { takeProviderReturn, type ProviderResume, type ProviderReturn } from '#ui/accounts'
import { config, labels, locale, locales } from '~/accounts'
import Keys from '../keys.vue'

const router = useRouter()
const resume = shallowRef<ProviderResume>()
const panel = shallowRef<ProviderReturn>()
onMounted(async () => {
  const result = await takeProviderReturn(router, config)
  resume.value = result?.resume
  if (!resume.value) panel.value = result
})
</script>
<template>
  <Keys v-if="resume" :resume="resume" />
  <CustomAccounts
    v-else-if="panel"
    :config="config"
    :provider-return="panel"
    :labels="labels"
    :locale="locale"
    :locales="locales"
  />
</template>
```

## Language model settings

Use [CustomAiSettings](custom-components.md#customaisettings) with a snapshot from your app. Authorize the person or organization on every request. Recheck edit rights, model eligibility, destination and budgets on the server. Send personal data only to local models or models in Germany. Verify the actual host, network address and processing location. A protocol or a preset cannot establish location.

Pass `presentation` with a sentence explaining what AI does in the app. Supply readable model names, locations and receiver names. Write three short lists covering data sent, replaced before sending and never sent. Link to the full explanation in your app's documentation. Keep the selection-bound `disclosure` for the activation check. Its text appears in the confirmation for integrations that have yet to pass `presentation`.

For multiple areas, pass display labels, current enabled states and any approval status the reader is allowed to see. Handle `area` with the original entry and the requested value. Check the target area and consent on the server before updating the snapshot. The switch and existing events apply to the current subject in the snapshot. The app enforces approval from every required member and invalidates consent after a model change.

When own models are allowed, map ai-go 0.1.0 `Settings.Model` to `own` and `HasKey` to `hasKey`. Map `Provider` to `protocol` (`openai` or `claude`). Use the base URL, for example `https://north.example.com/v1`. The client appends `/chat/completions` or `/messages`. Require HTTPS by default. Allow local exceptions only where the backend supports them. Keep `policy.approve` local and restrict it to approved destinations. Never send credentials in the draft preview.

When policy forbids own models, `Settings` returns empty settings even for an existing record. To keep Remove available, read the saved metadata separately on the server after checking access to the subject. Supply `own` with that metadata and the stored-key indicator. Set `policy.allowOwn` and `own.eligible` to false. Never return the key.

Check which model the server can actually use. If ai-go cannot read the own key, `selectModel` returns an error without trying the operator model. Mark the operator fallback eligible only after verifying that the server can select and admit it. Recheck the selection after removal.

Give each saved selection a unique ID scoped to the subject and destination. Change it when the protocol, endpoint, provider or model changes. Prefer a valid, permitted own model over an eligible operator model. Bind disclosure and explicit consent to that ID. Start off without matching consent. Verify the ID again at activation and before sending data. Clear consent when the destination changes or the user removes the own model. Return the new snapshot and disclosure together. Ignore responses for an earlier subject or request.

Pass keys only in protected request bodies. Keep them out of telemetry, errors, URLs and browser storage. For `Save` and draft tests, reuse a stored key only if the protocol and endpoint match exactly. A name change alone permits reuse. Allow authorized `Remove` even when own models are forbidden. It deletes the model and key together.

Live tests require backend support beyond 0.1.0. Probe the submitted draft without saving it or changing consent. For a saved test resolve the selection again. Use synthetic input for structured replies and tool calls through the same admission, budget and network protections. Return only [classified results](custom-components.md#customaisettings). Map a missing local key, a generic provider error or ambiguous rejection to `inconclusive`. Never forward provider text.

Supply usage from the app. The budget store reserves and settles tokens but has no usage read method. Omit usage when unknown. A null limit means unlimited and zero blocks paid tests. Refresh usage after tests, including charged failures.

## Check page layouts

[Deutsch](de/layout.md)

Run the check on each pull request that changes a page. Use its measurements for review in place of inspecting screenshots. Install Playwright in the app and pass a page from your test browser and the URLs of the views to check.

```ts
import { checkLayout } from '@ostendorf-cloud/ui/scripts/layout.mjs'

await checkLayout(
  page,
  ['https://example.com/orders', 'https://example.com/settings'],
  async (page) => {
    await page.locator('main h1').waitFor()
  },
)
```

The optional callback waits for app data after each navigation. The check opens each URL once in light and once in dark mode and resizes to 390, 1280, 1920 and 2560 pixels. One error lists all findings. Use the system theme in the test context.

Use `checkLayoutCoverage('app/pages', urls)` before `checkLayout` to require a measured URL for each Nuxt page file. An `index.vue` maps to its directory route. For dynamic or custom routes supply a concrete pathname in `routes`, keyed by the relative page file. Use `exceptions` with the same keys and give each excluded file a reason.

At 1920 and 2560 pixels the maximum page width is 1280 pixels, or 880 pixels for settings and account. The check measures the content, including content outside page frames, and allows one pixel of tolerance for width and centering in the space beside navigation. An outer page frame inside `main` must align with the center of the usable main area, even when another wrapper contains the frame. Routes ending in `/settings` or `/account` use the 880-pixel limit with or without a page frame. Reading frames keep their prose width. Lists fill the available content column inside the page frame.

Settings tabs sit above the content. Mark custom group navigation with `data-layout-settings-tabs`. In a settings card, use `data-layout-settings-row` and `data-layout-label` for custom rows. At the two wide viewports the trailing control aligns with the right edge of the card’s content area. A row can have an amount field before its switch. A switch may sit at most one card width from its label. Tiles from `CustomMark` in rows below each other must share a left edge within a card.

The check recognizes UI cards, page frames and menus. For custom markup use `data-layout-card`, `data-layout-column` and `data-layout-frame` on the corresponding elements. Mark a wider field with a reason such as `data-layout-wide="Full path for import"`. Mark custom controls with `data-layout-control="user-menu language sign-out"` using only the functions they offer.

Rows in one list or adjacent lists should use the same controls. Use `data-layout-rows` on the common parent for related lists with separate wrappers. Give each record a stable, type-specific `data-layout-record` value such as `order:7` on its row. The check also detects repeated single links to a local detail page. It does not infer identity from display text.

Enable `templates` from the layer's ESLint configuration to catch buttons that change between labels such as Enable and Disable. Use a switch with a stable label.

## Settings page

Open [the playground example](../.playground/app/pages/settings.vue) at `/settings?groups=10&tab=workspace#workspace-options`. Enter a note, choose General and go back. The workspace stays mounted with its draft. Use Demo controls to withdraw access to Data or show just one group.

In an app with prefixed routes, place this example in the settings page. At `/de-DE/businesses/demo/settings?from=profile`, the workspace link keeps the business, language and `from` value. Replace the example flag with the current permission.

```vue
<script setup lang="ts">
import { settingsLabels, settingsLink, type SettingsGroup } from '#ui/settings'

const route = useRoute()
const de = computed(() => route.path.startsWith('/de-DE/'))
const labels = computed(() => settingsLabels[de.value ? 'de-DE' : 'en-US'])
const workspace = computed(() => (de.value ? 'Arbeitsbereich' : 'Workspace'))
const canEdit = ref(true)
const groups = computed<SettingsGroup[]>(() => [
  { id: 'general', label: labels.value.general, cards: ['account'] },
  { id: 'workspace', label: workspace.value, cards: canEdit.value ? ['workspace-options'] : [] },
])
</script>

<template>
  <CustomSettingsPage
    :labels="labels"
    :groups="groups"
    :card-labels="{ account: labels.account, 'workspace-options': workspace }"
  >
    <template #account>
      <CustomSettingsAccount :labels="labels" display-name="Robin" email="robin@example.com">
        <NuxtLink v-if="canEdit" :to="settingsLink(route, 'workspace', 'workspace-options')">
          {{ workspace }}
        </NuxtLink>
      </CustomSettingsAccount>
    </template>
    <template #workspace-options>
      <CustomSettingsCard :title="workspace">
        <label>{{ de ? 'Notiz' : 'Note' }}<UiInput /></label>
      </CustomSettingsCard>
    </template>
  </CustomSettingsPage>
</template>
```

Keep the page key stable when the query or fragment changes. Reset it when switching accounts or businesses. Each group mounts on first visit. Use the slot’s `active` boolean to stop polling and close teleported dialogs when hidden. Removing a card destroys its local state. Keep control IDs unique even across hidden groups. `CustomAccounts` and `CustomAiSettings` close their own overlays in a hidden group. An open account dialog returns with its group and empty fields. One-time codes and keys remain available. Existing self-titled components such as `CustomAiSettings` go directly into a named slot with their own labels and events. Leave room at the top right for the permalink.

The app enforces access, routes language changes, manages subscriptions, downloads exports and confirms deletion. Keep product-specific tax and retention warnings, proof requirements and cleanup in that flow. See [settings cards](custom-components.md#settings-cards) for the bindings.

## Check translations

Run `pnpm exec ui-i18n-check` from the directory of an app or landing page that
depends on this package. The command uses Node and the Vue compiler already
installed by the app. It checks JSON messages and scans `.vue` and `.ts` files
for message keys and fixed template text.

Pass a JavaScript module as the only argument to change the defaults. The
module exports an object as its default export. Resolve paths from the
directory where you run the command.

| Setting          | Type                                                                            | Default        | Example                                                                                 |
| ---------------- | ------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------- |
| `localeDir`      | String                                                                          | `i18n/locales` | `locales`                                                                               |
| `sourceLocale`   | String                                                                          | `en-US`        | `en-GB`                                                                                 |
| `codeDir`        | String                                                                          | `app`          | `src`                                                                                   |
| `families`       | Array of objects with `prefix`, `values` and optional `extra`                   | `[]`           | `[{ prefix: 'errors.code', values: ['busy'], extra: ['unknown'] }]`                     |
| `landing`        | Boolean                                                                         | `false`        | `true` enables the check for developer instructions                                     |
| `appName`        | String                                                                          | Unset          | `My Wishes` requires that exact text when `app.name` exists                             |
| `products`       | Object with canonical names as keys and arrays of alternate spellings as values | `{}`           | `{ 'My Wishes': ['Wishlist'] }`                                                         |
| `exceptions`     | Array of objects with `file`, `key` and `text`                                  | `[]`           | `[{ file: 'i18n/locales/en-US.json', key: 'history.name', text: 'Formerly Wishlist' }]` |
| `docsDir`        | String                                                                          | Unset          | `../../docs` selects Markdown documentation checks                                      |
| `translationDir` | String                                                                          | `de`           | `fr` selects the translation directory inside `docsDir`                                 |

For example, save this as `i18n-check.mjs` for a landing page with an alternate
product spelling to flag.

```js
export default {
  landing: true,
  products: { 'Example App': ['exampleapp-old'] },
}
```

Run `pnpm exec ui-i18n-check i18n-check.mjs`. Product findings include the file,
key, original text and correct spelling. Markdown findings use the front
matter key or the body line number. Mark commands and code with backticks.
The check reads visible link labels and skips link destinations, domains and paths.

With `docsDir` set, the command compares page lists, required front matter,
headings, code blocks, pictures and internal links. The command exits with
`0` on success, `1` for findings or a read error and `2` for incorrect arguments.
Run `pnpm exec ui-i18n-check --help` for the command syntax.

## Check the legal pages of a built site

[Deutsch](de/impressum.md#prüfung-in-der-ci)

`ui-site-check` reads the prerendered HTML of a site. Run it in CI after `nuxt generate`, with the directory of the built site as its only argument:

```sh
pnpm exec nuxt generate
pnpm exec ui-site-check .output/public
```

In a GitHub Actions job that installs the packages:

```yaml
- run: pnpm exec nuxt generate
- run: pnpm exec ui-site-check .output/public
```

The command needs no browser and no running server. Check the build output before static-server fills in the operator. The command finds the languages by their folders, such as `de-DE` and `en-US`, and names them when it passes. A folder with a short name such as `de` counts when the `lang` attribute of its start page matches.

Every language needs `imprint/index.html` and `privacy/index.html`, built with `CustomLegalPage`:

| Page    | What the command checks                                                                                                                                               |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Both    | The page has a `main` element, a level 1 heading and the sentence on the binding German version. Its text holds no `undefined` or `null`                              |
| Imprint | The note on consumer dispute resolution appears once, directly below the contact details, with the exact heading and text of the language and without a link          |
| Privacy | The sections of `LegalController`, `LegalRights` and `LegalEncryption` appear once, the controller has an email address, and the note on dispute resolution is absent |

German folders need the German text, all others the English text. The command cannot check a single page app, because its HTML holds no page text. It exits with `0` on success, `1` for findings or a read error and `2` for incorrect arguments.

## Shared parts of a site

The layer has parts that every site needs. Each one is optional: a site or an app switches it on by using it, and an update changes nothing for an app that uses none.

| Part                                               | What it does                                                                                                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `#ui/locale`                                       | `storeLocale` keeps the language a visitor picked under `ui-locale` in the local storage. `preferredLocale` gives the stored language, else the one of the browser, else the default |
| `#ui/start-page`                                   | The HTML of an address without a language, such as `/` or `/imprint`                                                                                                                 |
| `CustomSiteHeader`                                 | A sticky header with the home link, the pages of the site, the language switch and the theme switch                                                                                  |
| `CustomStructuredSiteFooter`                       | Product, project links, legal links, optional version, license sentence and copyright                                                                                                |
| `CustomSiteFooter`                                 | The copyright line, the links of the project and the legal links                                                                                                                     |
| `CustomLegalPage`, `CustomLegalOperator`, `Legal…` | An imprint and a privacy page in German and English                                                                                                                                  |
| `#ui/operator`                                     | The type `Operator`, the placeholders of static-server for its values and `isComplete`                                                                                               |

Import `#ui/locale`, `#ui/start-page` and `#ui/operator` by these paths. The components need no import. Their props are in [Own components](custom-components.md).

Operator data is in no repository, no image and no default of the package. A deployment sets it at run time. An installation without it shows no imprint and no privacy page, or links to addresses of its own.

The legal texts are all rights reserved, see `NOTICE`. They describe the sites of their author. If you run a site of your own, do not use the `Legal…` components. Set `imprint_url` and `privacy_url` to your own pages.

The steps below switch a site with `@nuxtjs/i18n` and the strategy `prefix` to the shared parts, one part at a time. The library does not depend on `@nuxtjs/i18n`: your site keeps its routing and its messages.

### 1. Language

Turn off the detection of the module, so that it sets no cookie:

```ts
export default defineNuxtConfig({
  extends: ['@ostendorf-cloud/ui'],
  i18n: { strategy: 'prefix', detectBrowserLanguage: false },
})
```

Delete the own storage key or cookie and the code that reads or writes it. The header of step 3 stores the choice. An app without a header and without a start page calls both functions itself:

```ts
import { preferredLocale, storeLocale } from '#ui/locale'

const code = preferredLocale(['de-DE', 'en-US'], 'de-DE')
// After the visitor picked a language:
storeLocale('en-US')
```

A visitor who had chosen a language gets the language of the browser until the next choice. The old cookie or key is not read.

### 2. Start page

Add a server route for each address without a language. This one is `server/routes/imprint/index.html.ts`:

```ts
import { startPage } from '#ui/start-page'

export default defineEventHandler((event) => {
  setHeader(event, 'Content-Type', 'text/html; charset=utf-8')
  const base = useRuntimeConfig(event).app.baseURL.replace(/\/+$/, '')
  return startPage({
    locales: [
      { code: 'de-DE', name: 'Deutsch' },
      { code: 'en-US', name: 'English' },
    ],
    defaultLocale: 'de-DE',
    title: 'Impressum / Imprint',
    path: '/imprint',
    base,
    siteUrl: `https://__ss_origin__.invalid${base}`,
    icon: `${base}/favicon.svg`,
  })
})
```

Render the route at build time:

```ts
export default defineNuxtConfig({
  nitro: { prerender: { routes: ['/index.html', '/imprint/index.html', '/privacy/index.html'] } },
})
```

| Option          | Meaning                                                                            |
| --------------- | ---------------------------------------------------------------------------------- |
| `locales`       | `{ code, name }[]`, in the order of the links                                      |
| `defaultLocale` | The language when nothing matches                                                  |
| `title`         | Title and heading                                                                  |
| `path`          | The part after the language, for example `/imprint` or `/vtech/`. Empty by default |
| `base`          | The base path, for example `/__ss_base__`. Empty by default                        |
| `siteUrl`       | When set, the page has the `alternate` links with `hreflang` and `x-default`       |
| `icon`          | The address of the icon. Optional                                                  |

The script takes the stored language, else the first match in `navigator.languages`, else `defaultLocale`. It keeps the query and the fragment. Each language also has a link that works without JavaScript. Script and style are inline, and static-server allows them by their hashes.

Delete the own script, the own stylesheet and the own function that built these pages.

### 3. Header and footer

Pass the documentation URL and translated label to `CustomSiteHeader`. For a local page, use `:docs-url="router.resolve(localePath('/docs')).href"` to include the deployment prefix. Remove the old documentation link from `links` or the default slot to avoid a duplicate. Put the repository link and app button in `#controls`. Use short labels or icons with accessible names so the actions fit on a phone.

```vue
<script setup lang="ts">
const { t, locale, locales, setLocale } = useI18n()
const localePath = useLocalePath()
const router = useRouter()
const config = useRuntimeConfig().public
const footer = computed(() => ({
  locale: locale.value === 'de-DE' ? ('de' as const) : ('en' as const),
  docsUrl: config.docsUrl,
  repositoryUrl: config.repositoryUrl,
  imprintUrl: config.imprintUrl,
  privacyUrl: config.privacyUrl,
  termsUrl: router.resolve(localePath('/terms')).href,
  docsLabel: t('footer.docs'),
  repositoryLabel: t('footer.repository'),
  imprintLabel: t('footer.imprint'),
  privacyLabel: t('footer.privacy'),
  termsLabel: t('footer.terms'),
  linksLabel: t('footer.linksLabel'),
  legalLabel: t('footer.legalLabel'),
}))

const languages = computed(() =>
  locales.value.map((item) => ({ code: item.code, name: item.name ?? item.code })),
)
const choice = computed({
  get: () => locale.value as string,
  set: (code: string) => void setLocale(code as typeof locale.value),
})
</script>

<template>
  <CustomSiteHeader
    v-model="choice"
    :home-to="localePath('/')"
    :home-label="t('app.name')"
    :docs-url="config.docsUrl"
    :docs-label="t('footer.docs')"
    :nav-label="t('nav.label')"
    :links="[{ to: localePath('/projects'), label: t('nav.projects') }]"
    :locales="languages"
    :language-label="t('preferences.language')"
    :theme-label="t('preferences.theme')"
    :light-label="t('theme.light')"
    :dark-label="t('theme.dark')"
    :system-label="t('theme.system')"
  />
  <main>
    <NuxtPage />
  </main>
  <CustomStructuredSiteFooter
    v-bind="footer"
    :product="{ name: t('app.name'), line: t('footer.line') }"
    license="Apache-2.0"
    :license-url="config.licenseUrl"
  />
</template>
```

Check LICENSE and NOTICE for the work the footer describes. Choose `Apache-2.0` for Apache open source or `Elastic-2.0` for Elastic source available. When NOTICE reserves personal site content, use `reserved` even if Apache covers the code. Omit the product on a personal page.

```vue
<CustomStructuredSiteFooter v-bind="footer" license="reserved" />
```

The footer uses plain anchors. For a local page, pass the router’s resolved `href` so the URL includes the deployment path.

Check that visitors can open the repository without signing in before setting `repositoryUrl`. Omit private or unverified addresses. Keep the existing legal destinations. Omit `termsUrl` if the site has no terms. The [prop table](custom-components.md#customstructuredsitefooter) lists all labels and addresses. An app can bind reactive settings that arrive after mount.

Replace the old footer once per public layout, including sign-in and error pages. Move additional links to navigation or page content. Keep print exclusions and compact legal links in authenticated sidebars. In Duxt replace `DuxtFooter` in both default and docs layouts. Keep configured consent controls and required credits next to the footer. Check both languages and tab through the links on a phone.

#### App version

Use the app’s release metadata in both Duxt layouts (`default` and `docs`). For example, given a published release with `release.value` set to `0.4.0` and an optional `release.notesUrl`, add this binding in the shared footer component.

```ts
import type { AppVersion } from '#ui/app-version'

const version = computed<AppVersion>(() => ({
  kind: 'release',
  value: release.value,
  label: t('footer.version', { value: release.value }),
  releaseNotesUrl: release.notesUrl,
}))
```

Set `footer.version` to `Version {value}` in both `en-US` and `de-DE`. For an unpublished build use `{ kind: 'build', value: buildId, label: t('footer.build', { value: buildId }) }`. For example, translate `footer.build` as “Build {value}” in English and “Entwicklungsstand {value}” in German.

```vue
<CustomStructuredSiteFooter v-bind="footer" :version="version" license="reserved" />
```

Keep the license and product that apply to your site. The same binding works on `CustomSiteFooter`. In a signed-in sidebar, append [CustomAppVersion](custom-components.md#customappversion) after the existing links. Keep their destinations, accessible names and keyboard behavior.

```vue
<div class="flex flex-wrap items-center gap-3 text-sm">
  <LegalLinks />
  <CustomAppVersion :version="version" />
</div>
```

A static site writes placeholders of static-server into `runtimeConfig.public`:

```ts
export default defineNuxtConfig({
  runtimeConfig: {
    public: {
      repositoryUrl: 'https://__ss_repository_url__.invalid',
      docsUrl: 'https://__ss_docs_url__.invalid',
      licenseUrl: 'https://__ss_license_url__.invalid',
      imprintUrl: 'https://__ss_imprint_url__.invalid',
      privacyUrl: 'https://__ss_privacy_url__.invalid',
    },
  },
})
```

A footer link shows when its address is set. A deployment with its own imprint and privacy pages sets `imprint_url` and `privacy_url` to their full addresses, for example `https://example.com/imprint`. Setting the operator data alone adds no link.

### 4. Imprint and privacy page

[Deutsch](de/impressum.md)

With `kind="imprint"`, `CustomLegalOperator` automatically shows the consumer dispute resolution notice directly below the contact details. Pass the same `locale` to `CustomLegalPage` and `CustomLegalOperator` so the notice matches the language of the page.

`pages/imprint.vue`:

```vue
<script setup lang="ts">
import { operatorPlaceholders } from '#ui/operator'

const { t, locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
</script>

<template>
  <CustomLegalPage
    :title="t('imprint.title')"
    :locale="locale"
    :operator="operatorPlaceholders"
    :missing-label="t('legal.missing')"
    :german-to="switchLocalePath('de-DE')"
  >
    <CustomLegalOperator kind="imprint" :locale="locale" :operator="operatorPlaceholders" />
  </CustomLegalPage>
</template>
```

`pages/privacy.vue` puts the blocks the site needs in its own order, with its own sections between them:

```vue
<script setup lang="ts">
import {
  cloudflarePlaceholder,
  hetznerDatabaseBackupDaysPlaceholder,
  hetznerFileBackupDaysPlaceholder,
  hetznerFileLockDaysPlaceholder,
  hetznerHostingPlaceholder,
  hetznerMailPlaceholder,
  operatorPlaceholders,
  selfHostingPlaceholder,
} from '#ui/operator'

const { t, locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
</script>

<template>
  <CustomLegalPage
    :title="t('privacy.title')"
    :locale="locale"
    :operator="operatorPlaceholders"
    :missing-label="t('legal.missing')"
    :german-to="switchLocalePath('de-DE')"
  >
    <LegalHosting
      :locale="locale"
      :self-hosting="selfHostingPlaceholder"
      :hetzner-hosting="hetznerHostingPlaceholder"
    />
    <LegalCloudflare :locale="locale" :cloudflare="cloudflarePlaceholder" />
    <LegalCopies
      :locale="locale"
      :database-backup-days="hetznerDatabaseBackupDaysPlaceholder"
      :file-backup-days="hetznerFileBackupDaysPlaceholder"
      :file-lock-days="hetznerFileLockDaysPlaceholder"
      :files="t('privacy.files')"
    />
    <section id="model" class="space-y-3">
      <h2 class="text-xl font-semibold">
        {{ locale === 'de-DE' ? 'Sprachmodell' : 'Language model' }}
      </h2>
      <LegalModelProvider
        :locale="locale"
        shared-model
        name="https://__ss_model_provider_name__.invalid"
        country="https://__ss_model_provider_country__.invalid"
        :localized-country="
          locale === 'de-DE'
            ? 'https://__ss_model_provider_country_de_de__.invalid'
            : 'https://__ss_model_provider_country_en_us__.invalid'
        "
      />
    </section>
    <LegalController :locale="locale" :operator="operatorPlaceholders" />
    <LegalRights :locale="locale" />
    <LegalEncryption :locale="locale" :cloudflare="cloudflarePlaceholder" />
    <LegalLocalStorage :locale="locale">
      <p v-if="locale === 'de-DE'">Außerdem speichert Ihr Browser …</p>
      <p v-else>Your browser also stores …</p>
    </LegalLocalStorage>
    <LegalServerLogs
      :locale="locale"
      :self-hosting="selfHostingPlaceholder"
      :hetzner-hosting="hetznerHostingPlaceholder"
    />
    <LegalContact :locale="locale" :hetzner-mail="hetznerMailPlaceholder" />
  </CustomLegalPage>
</template>
```

The last paragraph of `LegalLocalStorage` says that nothing else is stored. A site that stores more names it in the slot. A site that stores nothing more leaves the slot empty.

Put `LegalModelProvider` inside your existing model section. If users can choose a personal model, pass `shared-model` as shown above to name the provider of the shared model only. Omit it to use the default wording that identifies the provider as the recipient of the data.

The wording does not affect the country. Keep both country markers when you prerender the page. At deployment, set either `model_provider_country` for both languages or the pair `model_provider_country_de_de` and `model_provider_country_en_us`. Leave the unused settings empty. With no country, only the provider sentence appears. With no `model_provider_name`, the section stays and the paragraph disappears.

Declare every variable in `static-server.yaml`. static-server refuses to start when a placeholder has no variable, and `operatorPlaceholders` brings all twelve into the build.

```yaml
variables:
  repository_url: { type: url }
  docs_url: { type: url }
  license_url: { type: url }
  imprint_url: { type: url }
  privacy_url: { type: url }
  privacy_self_hosting: { type: text }
  privacy_hetzner_hosting: { type: text }
  privacy_cloudflare: { type: text }
  privacy_hetzner_mail: { type: text }
  privacy_hetzner_database_backup_days: { type: text }
  privacy_hetzner_file_backup_days: { type: text }
  privacy_hetzner_file_lock_days: { type: text }
  model_provider_name: { type: text }
  model_provider_country: { type: text }
  model_provider_country_de_de: { type: text }
  model_provider_country_en_us: { type: text }
  operator_name: { type: text }
  operator_street: { type: text }
  operator_postal_code: { type: text }
  operator_city: { type: text }
  operator_email: { type: text }
  operator_country: { type: text }
  operator_phone: { type: text }
  operator_representative: { type: text }
  operator_register: { type: text }
  operator_vat_id: { type: text }
  operator_content_responsible: { type: text }
  operator_data_protection: { type: text }
```

A deployment sets these values as `STATIC_SERVER_VAR_<NAME>`:

| Setting                                                                                       | Effect                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `operator_name`, `operator_street`, `operator_postal_code`, `operator_city`, `operator_email` | The legal pages show their text only when all five are set. Else they show the title and `missingLabel`                                                                 |
| The other `operator_*`                                                                        | Each adds its line. The German text shows no country                                                                                                                    |
| `privacy_self_hosting`                                                                        | Shows hosting on your own hardware in Germany. If you set both hosting values, `privacy_hetzner_hosting` wins                                                           |
| `privacy_hetzner_hosting`                                                                     | Shows hosting on a rented server in the European Union                                                                                                                  |
| `privacy_cloudflare`                                                                          | Adds the Cloudflare block and explains where the encrypted connection ends and starts again. The block states that you have a data processing agreement with Cloudflare |
| `privacy_hetzner_mail`                                                                        | Adds a paragraph about your mail server at Hetzner Online GmbH to the contact block                                                                                     |
| `privacy_hetzner_database_backup_days`                                                        | The longest time in days that a deleted record stays in the database backups at Hetzner Online GmbH in Germany                                                          |
| `privacy_hetzner_file_backup_days`                                                            | The longest time in days that a deleted or replaced file stays in copies there which expire by themselves                                                               |
| `privacy_hetzner_file_lock_days`                                                              | The days for which each copy of a file there is locked, counted from the copy, when the copies stay until someone deletes them                                          |
| `imprint_url`, `privacy_url`                                                                  | The legal links of the footer                                                                                                                                           |

The values are ASCII only. Write `Beispielstrasse`, not `Beispielstraße`. The types are in the [settings of static-server](https://github.com/ostendorf-cloud/static-server/blob/main/docs/04.reference/1.settings.md).

The privacy settings are optional. The four switches are `privacy_self_hosting`, `privacy_hetzner_hosting`, `privacy_cloudflare` and `privacy_hetzner_mail`. Any non-empty string turns a switch on, even `false`. Leave it empty to turn it off. For example, set `STATIC_SERVER_VAR_PRIVACY_CLOUDFLARE=on` if Cloudflare proxies requests and connects to your server over TLS.

| Deployment                                                                                         | Set                                                                                                                    |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Own hardware in Germany                                                                            | `privacy_self_hosting`                                                                                                 |
| A rented server in the European Union                                                              | `privacy_hetzner_hosting`                                                                                              |
| The host name goes through the proxy of Cloudflare, and Cloudflare connects to the server with TLS | Also set `privacy_cloudflare`                                                                                          |
| Cloudflare only answers DNS queries                                                                | Leave `privacy_cloudflare` empty                                                                                       |
| You run your mail server on a server rented from Hetzner Online GmbH                               | Also set `privacy_hetzner_mail`                                                                                        |
| Database backups go to Hetzner Online GmbH in Germany                                              | Also set `privacy_hetzner_database_backup_days`                                                                        |
| Copies of files go to Hetzner Online GmbH in Germany                                               | Also set `privacy_hetzner_file_backup_days` for copies that expire, `privacy_hetzner_file_lock_days` for locked copies |
| Any other hosting                                                                                  | Leave both hosting settings empty. No block describes it                                                               |

Both hosting settings show the server log block. For own hardware, it says that the application and ingress logs are deleted within 30 days unless needed as evidence. For a rented server, it gives no deadline. Set only one hosting value. If you set both, the browser hides the text for own hardware, but it stays in the HTML.

The three settings that end in `_days` take a whole number of days. Leave one empty when there are no such copies, because `0` would show "0 days". For a setting that names the longest time, take the retention plus the time between two backup runs, so the number is higher than the retention alone.

An app without copies of files imports and declares only `hetznerDatabaseBackupDaysPlaceholder` and its variable, and passes no `files`. static-server does not start with a placeholder whose variable is not declared.

Each app with a chart names the chart value like the setting, in camelCase. The values are integers with the minimum 0 and the default `0`, and the chart sets the variable only when the value is not `0`.

| Setting                                | Chart value                        |
| -------------------------------------- | ---------------------------------- |
| `privacy_hetzner_database_backup_days` | `privacyHetznerDatabaseBackupDays` |
| `privacy_hetzner_file_backup_days`     | `privacyHetznerFileBackupDays`     |
| `privacy_hetzner_file_lock_days`       | `privacyHetznerFileLockDays`       |

A single page app has no placeholders in its build. Its `static-server.yaml` declares the variables as above and also lists them under `runtime_config`:

```yaml
runtime_config:
  path: /config.json
  variables:
    [
      imprint_url,
      privacy_url,
      privacy_self_hosting,
      privacy_hetzner_hosting,
      privacy_cloudflare,
      privacy_hetzner_mail,
      privacy_hetzner_database_backup_days,
      privacy_hetzner_file_backup_days,
      privacy_hetzner_file_lock_days,
      operator_name,
      operator_street,
      operator_postal_code,
      operator_city,
      operator_email,
      operator_phone,
    ]
```

A variable that is not set is missing in the file, so give each value a default. Pass `null` while the file loads:

```ts
import type { Operator } from '#ui/operator'

const config = ref<Record<string, string> | null>(null)
onMounted(async () => (config.value = await $fetch('/config.json')))

const operator = computed<Operator | null>(() => {
  const values = config.value
  if (!values) return null
  return {
    name: values.operator_name ?? '',
    street: values.operator_street ?? '',
    postalCode: values.operator_postal_code ?? '',
    city: values.operator_city ?? '',
    email: values.operator_email ?? '',
    phone: values.operator_phone ?? '',
  }
})
const selfHosting = computed(() => config.value?.privacy_self_hosting ?? '')
```

Read `privacy_hetzner_hosting`, `privacy_cloudflare`, `privacy_hetzner_mail`, `privacy_hetzner_database_backup_days`, `privacy_hetzner_file_backup_days` and `privacy_hetzner_file_lock_days` the same way as `selfHosting`. Pass the values to the blocks in place of the placeholders.

Add `country`, `representative`, `register`, `vatId`, `contentResponsible` and `dataProtection` the same way when a deployment sets them, and list their variables.

### 5. What to delete

- The own header, footer and language storage.
- The own start page script, its stylesheet and the function that built the pages.
- The own frame of the legal pages, the own operator block and the copies of the shared text blocks. The sections that only your site has stay.
- The own operator placeholders, the operator words and the tests of the deleted code.

## Content security policy

The charts, the resizable panels, the scroll area, the select and the combobox work under the content security policy of [static-server](https://github.com/ostendorf-cloud/static-server): `style-src 'self'` plus the hashes of the served document. The app configures nothing for it.

For the charts, a Vite plugin of the layer replaces the modules which write styles, so they work without a hash. For the other four, the layer adds `<style media="not all">` elements to the head. They style nothing, and their hashes allow the elements with the same text that reka-ui adds at run time. A policy that does not hash the document needs the hashes of these elements added by hand. The splitter still reports one violation for an empty style element when it sets a cursor, and the cursor changes all the same.

At run time, `componentToString` returns an element, although its type says `string`. Pass the result to the `template` of `UiChartCrosshair`, or use it as a function in the `triggers` of `UiChartTooltip`. Both accept an element. Do not treat it as text.

## Skill for coding agents

The skill `use-ui` tells a coding agent how an app uses the library: install, layer, component names, labels and tokens. Install it in one of two ways, one of them is enough.

As a plugin, for Claude Code:

```sh
claude plugin marketplace add ostendorf-cloud/ui
claude plugin install ui@ui
```

With `npx skills`, run in the folder of the app, for Claude Code, Codex and Antigravity:

```sh
npx skills add ostendorf-cloud/ui --skill use-ui -a claude-code -a codex -a antigravity
```

## Next

- [Components of the library](components.md) lists the upstream groups and which own component replaces which.
- [Own components](custom-components.md) has the props of every `Custom` component.
- [Composables](composables.md) has the hooks such as `useSidebar`.

## Language and theme

Replace the app's UserMenu and preference handlers with the shared menu. Keep the route change and storeLocale call in the locale handler. Use CustomHeaderControls on signed-out pages and CustomSettingsAppearance in General. For a sidebar footer use

```vue
<CustomUserMenu
  v-model="locale"
  :locales="locales"
  :labels="menuLabels"
  :account-id="account.id"
  :name="account.email"
  settings-to="/settings"
  @sign-out="logout"
/>
```

For a header without a sidebar use

```vue
<CustomUserMenu
  variant="button"
  v-model="locale"
  :locales="locales"
  :labels="menuLabels"
  :account-id="account.id"
  :name="account.email"
  @sign-out="logout"
/>
```

Import the default export and `templates` from the layer's `app/eslint.mjs` and pass both to `withNuxt(shared, templates)`. The rules catch assignments and models on preference and custom LocaleFlag menus. A language select without a flag escapes detection. Merge existing no-restricted-syntax lists because the last rule replaces previous entries.

## Accounts on a chosen server

Use a relative mount in the browser. Supplying only a fetch function keeps cookies, same-origin requests and mutation CSRF checks.

```ts
import type { AccountConfig } from '#ui/accounts'

const web: AccountConfig = { mount: '/auth', csrfCookie: 'csrf' }
const phone: AccountConfig = {
  mount: 'https://chosen.example/team/auth/',
  fetch: (request) => host.send(request),
  mobile: {
    signal: session.signal,
    signIn: (command, signal) => host.signIn(command, signal),
    verify: (command, provider, signal) => host.verify(command, provider, signal),
    signOut: () => host.signOut(),
  },
}
```

Here the host supplies the chosen address and a new AbortController named `session` for each session. Accept self-hosted HTTPS addresses. Use plain path segments, with an optional trailing slash. Omit credentials, query, fragment, dot segments, escapes, backslashes and repeated separators. Keep the configuration fixed. Abort the session and remount the panel and any shared state with a fresh configuration when switching servers.

Before attaching a bearer credential, check the exact HTTPS origin including the port and the path under the chosen mount with a slash boundary. Preserve operation queries. Disable cookies and reject redirects in the transport before following any hop. A response check comes too late to protect credentials. Pass cancellation through reads, writes and refresh. Only the host stores credentials and handles refresh. Return the final response, including a final 401 or 403. Never log credentials, proofs or response bodies. Mobile calls reject fetch overrides, middleware and headers other than Accept and Content-Type.

The host handles sign-in, registration, mail sign-in and provider linking. Handle incoming sign-in links in the host. For fresh proof, return `{ challenge, expiresAt }` with the server expiry in ISO format. An absent provider means passkey verification. Supply `credential` for passkey registration. Missing capabilities show the caller's unsupported message. Password verification uses the typed client. Skip browser provider returns on the phone.

Use `state.signOut()` for the phone menu, including during a pending load. Host sign-out must abort the session, revoke when reachable and erase local credentials, registrations, web storage, cache and queued data even offline. Prevent a late refresh from saving credentials. Accepted deletion also calls sign-out. The email confirmation page emits `deleted` only after mobile sign-out succeeds. If sign-out fails, the page shows the acceptance and a cleanup warning. The host must handle any remaining local cleanup without repeating the deletion. A pending email request can still be withdrawn.

### Optional iPhone privacy paragraphs

Import `mobilePrivacy` from `#ui/legal/text`. Inside the existing CustomLegalPage slot, select only the applicable entries for `en-US` or `de-DE`.

```vue
<p>{{ mobilePrivacy[locale].unlock }}</p>
<p>{{ mobilePrivacy[locale].cache }}</p>
```

Select `distribution` and `push` separately. The web default includes none. My Wishes supplies its own queue, photo and audience text. Before activation the owner reviews both languages. For My Wishes task 2302, the first published UI version is pending. After publication verify the registry tag contains the merged change and report that version there. Verify bearer routing, refresh, proof and erasure with accounts-go and the real host before adoption.
