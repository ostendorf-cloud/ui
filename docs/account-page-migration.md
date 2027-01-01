# Move account controls to Your account

Your app uses one account page for personal controls and one settings page for app controls. Start with a published version of the UI layer that includes `CustomAccountPage` and `CustomSidebarNavigation`.

1. List your current account controls and their URLs. Record what moves and which existing handlers the app still uses.

   | Current control                                               | Destination                                    |
   | ------------------------------------------------------------- | ---------------------------------------------- |
   | Profile details and editing                                   | Your account, profile card and `profile` panel |
   | Request a confirmation email (`sendMail`)                     | Your account, `profile` panel                  |
   | Passkeys, password, second factor and linked sign-ins         | Your account, Sign-in                          |
   | Sessions and session termination                              | Your account, Signed-in devices                |
   | Language and theme                                            | Your account, Language and appearance          |
   | API keys, each export and account deletion                    | Your account, Access and data                  |
   | Notifications, AI and other options for the app               | Settings                                       |
   | Email verification, deletion confirmation and provider return | Existing callback handlers                     |

   If `state.choices` includes `sendMail`, call `state.sendConfirmationMail()` from the profile panel and display `state.message`. If the request fails, the user can still save profile edits in the open panel.

2. Mount `CustomAccountPage` at `localePath(accountPath)` and `CustomSettingsPage` at `localePath(settingsPath)`. Import both path constants from `#ui/account-page`. They resolve to `/account` and `/settings` before the locale prefix. Pass the app's settings groups to `CustomSettingsPage` with `app-only`. Move the personal slots out of Settings. The page also filters reserved account card IDs in this mode.
3. Pass the profile and a `panels` entry for each supported action. Supply the matching slot with the app's existing control or form. The page requires both a label and a slot to render a panel. Use a conditional `#devices` or `#appearance` slot when its capability is available. Reuse `CustomProfileEditor`, `CustomAccountSessions`, `CustomAccountProviders`, `CustomLanguageSwitch`, `CustomThemeSwitch`, `CustomSettingsExport` and `CustomAccountDeletion` where they fit. Keep the existing reauthentication and confirmation flow inside the corresponding panel. Pass `second-factor-enabled` with the current server state to show the second-factor switch. It opens the existing panel for setup or removal. Write one row with a label for each switch in `#appearance`. `CustomLanguageSwitch` and `CustomThemeSwitch` add the colored tile there, and the theme switch shows all three choices. Read capabilities and summaries from the app or server. If the server cannot provide a detail, omit it.
4. Redirect each old page and settings deep link to its localized destination. Map account actions to `?panel=<panel-id>`. Keep query parameters and fragments that the destination still consumes. For example, an old `/<locale>/profile` can redirect to `/<locale>/account?panel=profile`. Keep existing mail and provider callback paths and their token handling. Change the post-completion destination at the point where the handler already consumes its proof.
5. Give `CustomUserMenu` an `account-navigation` object with `accountTo`, `settingsTo` and the translated `label` for Your account. Put `CustomSidebarNavigation` inside `UiSidebarContent` in the existing sidebar provider. Supply one leading group without a label for Overview. Give each other group a label and each entry an icon. Use the `trailing` slot for existing badges. Keep the sidebar trigger for phones.
6. Run `checkAccountPlacement(page)` from `@ostendorf-cloud/ui/scripts/layout.mjs` after each signed-in test page renders its controls. Mark app-owned account controls with `data-ui-account-part="profile"` or another name that identifies the control in the report. Visit routes where account controls used to appear, the account page and its open panels. Keep callback views in their own flow tests.

Open your old bookmarks and follow a test email link and a test provider return. Check that the signed-in menu has Your account, Settings and Sign out. Open each panel with the keyboard and use Back to close it. Check the phone sidebar in both themes with demo data.

See the [shared component reference](custom-components.md#app-layouts) and the [account management guide](custom-components.md#customaccounts) for the controls behind the page.

## Sign out all other devices

Update the server to accounts-go v0.9.0 or later first. Review the [v0.9.0 changes](https://github.com/ostendorf-cloud/accounts-go/releases/tag/v0.9.0) for fresh phone sign-in approval and session and profile cleanup. Verify that the browser mount supports `POST /v1/sessions/logout-others` with the session cookie and CSRF proof. Then update the UI through the usual dependency updates.

Keep `CustomAccountSessions` in `#devices` with the same account state. Forward `logoutOthers` and `canLogoutOthers` if the app wraps the state in a store. Supply the header slot only for a server that supports the action. The action is absent on mobile.

```vue
<template v-if="supportsLogoutOthers && state.logoutOthers" #devices-action>
  <UiButton
    variant="ghost"
    class="h-auto min-h-11 max-w-full whitespace-normal text-muted-foreground"
    :aria-disabled="!state.canLogoutOthers"
    @click="state.logoutOthers?.()"
  >
    {{ labels.logoutOthers }}
  </UiButton>
</template>
```

Translate the button as “Sign out all other devices” or “Alle anderen abmelden”. The current browser stays signed in. The session list reloads from page one. If the write fails, the user can activate the button again. If the reload fails, the list offers a retry that only reads sessions. Keep the existing cache cleanup for `logout-all`.
