# Accounts

- Use `CustomUserMenu` in the sidebar or its button variant in a header.
- Pass translated `accountDescription` and `settingsDescription` in `account-navigation` to explain the two links.
- Offer language and theme in the user menu, signed-out header controls and General. Group header switches in `CustomHeaderControls`.
- Use `CustomSignInButtons` with a `{provider}` placeholder for provider sign-in.
- Pass accountDeletionLabels for the locale as labels.accountDeletion with accounts-go v0.6.0.
- Share useAccounts with CustomAccountDeletion at the end of General and provide translated consequences.
- For accounts without a password, passkey or linked provider, upgrade every server replica to accounts-go v0.10.0 or later. A recent sign-in then requests the deletion email with `{}`. Explicit proof stays required when the account has a method.
- On a sign-in that is too old, show sign-in after `account` reports no account. Let the person restart the deletion. Never repeat the request.
- Use CustomAccountDeletionPage on a dedicated route after takeMailLink removes the fragment.

- Follow [account setup](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#accounts) for the mount, CSRF cookie, enabled actions and session changes.
- Render `CustomSignIn` standalone or use `CustomAccounts` with `signIn`. Share one `useAccounts` state. Supply localized labels, heading, divider, legal links, a logo slot and one host language switch.
- Before session redirects call `matchesProviderReturnPath(pathname, config.providerReturnPath)` from `#ui/accounts` with the external pathname. Include the base and configure no trailing slash except for root. Migrate exact comparisons in Inbox Agent, Cashflut and Wishlist.
- Consume each return once. Keep progress through navigation. Provider proof starts on activation. Review and submit the protected change separately.
- Await `takeProviderReturn(router, config)` before mounting with `providerReturn` on the configured `providerReturnPath`.
- On mail landing pages, await `takeMailLink(router, action)` in the browser before mounting `CustomAccounts` with `mail`.
- Translate `CustomAccounts` labels.
- With accounts-go v0.4.0, supply `labels.access` and `labels.invitations` on sign-in and return routes.
- Use `mailLogin` or `invitation` for [landing routes](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#invitations-and-email-sign-in).
- Pass [manager choices](https://github.com/ostendorf-cloud/ui/blob/main/docs/custom-components.md#customaccounts) only for authorized issuers.
- For [scoped invitations](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#invitations-for-a-scope), set `manager.scope`, hide unavailable actions with `create: false` or `revoke: false` and check the payload in the `invitation` slot.
- Supply `labels.editor` with accounts-go v0.3.0 for profile editing.
- With accounts-go v0.8.0, add `labels.editor.names` for separate names, `labels.manageProvider` for links to linked provider accounts and `labels.sessions` for browser session controls. Follow the [account settings setup](https://github.com/ostendorf-cloud/ui/blob/main/docs/using-in-an-app.md#profile-names-providers-and-sessions) and clear the account cache on `logout-all`.
- To sign out other devices, update accounts-go to v0.9.0 or later first and check the new phone approval and cleanup requirements. Verify `POST /v1/sessions/logout-others` on the browser mount, then update the UI through normal dependency updates. Forward `logoutOthers` and `canLogoutOthers` through the store. Supply `#devices-action` only with server support and keep `CustomAccountSessions` in `#devices`. Follow the [account page guide](https://github.com/ostendorf-cloud/ui/blob/main/docs/account-page-migration.md#sign-out-all-other-devices).
- Handle session changes with `account` and update the same person's identity with `profile`.
- Give `CustomAvatar` a stable `accountId`, the name or full email as `identity` and an authorized `pictureUrl` when available.
- Set `decorative` beside visible identity text.
- Route `navigate` and `locale`.
- Reuse `ui-locale` and retire the app's language cookie during migration.

## Mobile hosts

- Use `{ mount: '/auth', csrfCookie: 'csrf' }` on the web. Fetch injection alone keeps browser behavior.
- For a phone use `{ mount: chosenHttpsMount, fetch: hostFetch, mobile: { signal, signIn, verify, signOut } }`. Check the exact HTTPS origin and mount path before attaching credentials. Reject escapes, user information, queries and fragments in the mount. Omit cookies and reject redirects before following them.
- Keep sign-in, fresh proof, bearer storage and refresh in the host. Honor cancellation. Abort and remount on server change. Use `state.signOut()` for the mobile menu. Revoke when reachable and erase local data even offline and after accepted deletion. If mobile sign-out fails after email confirmation, handle cleanup in the host. The page shows a warning and withholds `deleted`.
- Select `mobilePrivacy['en-US'].cache` or the matching `de-DE` text from `#ui/legal/text` inside CustomLegalPage. Opt into `distribution`, `push` and `unlock` separately. Confirm wording before enabling it. Check the published version and real host flows for My Wishes task 2302.

## One external provider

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

## Identity confirmation

- Set `labels.confirmation` from `accountConfirmationLabels[locale]`. Override `text` for an app action. In your own copy, add `signInAgain` and `signInAgainText` for the deletion dialog.
- With a custom account form, render `CustomIdentityConfirmation` with `state.identity` and `labels`. Await `state.submit`.
- For an app action, render the dialog with the state from `useIdentityConfirmation`. Pass the write to `run`. Keep secrets out of `input`. Use a flat string record of at most 2048 UTF-8 JSON bytes.
- Read `resume` once from `takeProviderReturn` into a `shallowRef` before mounting the action. Validate the returned input. Pass the return to the panel only when there is no `resume`.
