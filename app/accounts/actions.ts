// SPDX-License-Identifier: Apache-2.0
import type { AccountConfirmationLabels } from './confirmation-labels'
import type { Schema } from './client'

export interface AccountActions {
  deletion?: boolean
  apiKeys?: boolean
  totpSetup?: boolean
  confirmationMail?: boolean
}
export type Operation = Schema['CredentialOperation'] | 'deletion'
type MailAction = 'mailRequest' | 'mailLogin'
export type Action =
  | MailAction
  | Operation
  | 'login'
  | 'signup'
  | 'resetRequest'
  | 'reset'
  | 'confirmEmail'
  | 'sendMail'
  | 'passkey'
  | 'provider'
  | 'logout'
  | 'complete'
  | 'confirmTotp'
  | 'revoke'
export interface Command {
  action: Action
  target?: string
  subject?: string
  issuer?: string
  detail?: string
  kind?: string
  proof?: Operation
}
export type Field =
  'email' | 'password' | 'newPassword' | 'currentPassword' | 'name' | 'scope' | 'otp' | 'recovery'
export function displayName(raw: string) {
  const value = raw.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, '')
  return value && !/[\p{Cc}\p{Cs}]/u.test(raw) && Array.from(value).length <= 100
    ? value
    : undefined
}
export function profileName(account: {
  displayName?: string
  firstName?: string | null
  lastName?: string | null
}) {
  return account.displayName || [account.firstName, account.lastName].filter(Boolean).join(' ')
}

export type ProfileLabels = Record<
  | 'name'
  | 'hint'
  | 'saveName'
  | 'clear'
  | 'picture'
  | 'replace'
  | 'remove'
  | 'savePicture'
  | 'preview'
  | 'horizontal'
  | 'vertical'
  | 'zoom'
  | 'invalidName'
  | 'invalidPicture'
  | 'large',
  string
> & { names?: Record<'firstName' | 'lastName' | 'clearFirstName' | 'clearLastName', string> }
export type ProfileAccount = Schema['Account'] & {
  displayName?: string
  firstName?: string | null
  lastName?: string | null
  pictureUrl?: string
  pictureVersion?: string
}
export type ProfileChange = { name: string | null } | { picture: Blob | null }
type NameChange = { name?: string | null; firstName?: string | null; lastName?: string | null }
export type ProfileSaveInput =
  | (NameChange &
      ({ name: string | null } | { firstName: string | null } | { lastName: string | null }))
  | { picture: Blob | null }
export type SessionLabels = Record<
  | 'heading'
  | 'created'
  | 'lastUsed'
  | 'expires'
  | 'current'
  | 'loading'
  | 'empty'
  | 'more'
  | 'retry'
  | 'loadError'
  | 'logoutAll'
  | 'confirm'
  | 'consequences'
  | 'cancel'
  | 'loggingOut'
  | 'logoutError'
  | 'loggedOut',
  string
>
export type AccountLabels = Record<
  | Exclude<Action, MailAction>
  | Field
  | 'retry'
  | 'pending'
  | 'success'
  | 'accepted'
  | 'cancel'
  | 'dismiss'
  | 'error'
  | 'invalidInput'
  | 'unsupported'
  | 'canceled'
  | 'profile'
  | 'account'
  | 'security'
  | 'apiKeys'
  | 'warning'
  | 'language'
  | 'secret'
  | 'codes'
  | 'setup'
  | 'remaining'
  | 'recent'
  | 'verify'
  | 'unknownProvider'
  | 'secondFactor'
  | 'emptyKeys'
  | 'emptyPasskeys'
  | 'signedOut',
  string
> & {
  confirmation?: AccountConfirmationLabels
  access?: Record<
    MailAction | 'inbox' | 'invalidMail' | 'closed' | 'invitation_only' | 'open' | 'combined',
    string
  >
  invitations?: Record<
    | Schema['InvitationPreview']['status']
    | 'from'
    | 'destination'
    | 'purpose'
    | 'accept'
    | 'request'
    | 'proof'
    | 'paste'
    | 'manage'
    | 'delivery'
    | 'mail'
    | 'link'
    | 'expires'
    | 'create'
    | 'copy'
    | 'copied'
    | 'copyFailed'
    | 'empty'
    | 'revoke'
    | 'denied'
    | 'switchAccount'
    | 'apply'
    | 'sent',
    string
  >
  accountDeletion?: import('./deletion').AccountDeletionLabels
  editor?: ProfileLabels
  manageProvider?: string
  sessions?: SessionLabels
  problems: Record<string, string>
}
export type Snapshot = {
  deletion?: Schema['DeletionStatus']
  offered: Schema['OfferedMethods']
  account?: ProfileAccount
  methods?: Schema['AccountMethods']
  keys: Schema['APIKey'][]
  passkeys: Schema['Passkey'][]
}
export function commandLabel(labels: AccountLabels, action: Action) {
  return action === 'mailLogin' || action === 'mailRequest'
    ? labels.access![action]
    : labels[action]
}
export function commandText(labels: AccountLabels, command: Command) {
  const text = commandLabel(labels, command.action)
  return command.action === 'provider'
    ? text.replace('{provider}', () => command.detail ?? '')
    : text
}
export function commands(
  s: Snapshot,
  actions: AccountActions,
  mail?: string,
  access = false,
  invited = false,
  withDeletion = false,
) {
  const list: Command[] = []
  const add = (action: Action, target?: string, detail?: string, subject?: string) =>
    list.push({ action, target, detail, subject })
  const change = (
    action: Operation,
    target?: string,
    detail?: string,
    subject?: string,
    issuer?: string,
    kind?: string,
  ) => list.push({ action, proof: action, target, detail, subject, issuer, ...(kind && { kind }) })
  const { offered, methods } = s
  if (mail === 'reset' && offered.password_reset) add(mail)
  if (mail === 'confirmEmail' && actions.confirmationMail !== false) add(mail)
  if (!methods) {
    if (offered.password) add('login')
    if (access && offered.email_sign_in) add(mail === 'mailLogin' ? 'mailLogin' : 'mailRequest')
    if (
      offered.password &&
      (offered.signup_mode
        ? offered.signup_mode === 'open' || (offered.signup_mode === 'invitation_only' && invited)
        : offered.signup)
    )
      add('signup')
    if (offered.password_reset) add('resetRequest')
    if (offered.passkey) add('passkey')
    for (const p of offered.providers)
      list.push({ action: 'provider', target: p.id, detail: p.display_name, kind: p.kind })
    return list.map((c) => Object.freeze(c))
  }
  add('logout')
  change('change_password')
  if (actions.confirmationMail !== false) add('sendMail')
  if (actions.totpSetup !== false) change('setup_totp')
  if (methods.totp_enabled) {
    change('regenerate_codes')
    change('disable_totp')
  }
  if (offered.passkey) {
    change('register_passkey')
    for (const key of s.passkeys) change('remove_passkey', key.id, key.id)
  }
  for (const p of offered.providers)
    change('link_oidc', p.id, p.display_name, undefined, undefined, p.kind)
  for (const identity of methods.identities.items) {
    const p = identity.provider
    if (identity.removable && p)
      change(
        'unlink_oidc',
        p.id,
        [p.display_name, identity.email, identity.subject].filter(Boolean).join(' · '),
        identity.subject,
        identity.issuer,
      )
  }
  if (actions.apiKeys !== false) {
    change('create_api_key')
    for (const key of s.keys) add('revoke', key.id, [key.name, key.scope, key.id].join(' · '))
  }
  if (actions.deletion !== false && (!withDeletion || s.deletion?.pending === false))
    change('deletion')
  return list.map((c) => Object.freeze(c))
}

export function fields(action: Action): Field[] {
  switch (action) {
    case 'login':
      return ['email', 'password']
    case 'signup':
      return ['email', 'newPassword']
    case 'change_password':
    case 'reset':
      return ['newPassword']
    case 'mailRequest':
    case 'resetRequest':
      return ['email']
    case 'create_api_key':
      return ['name', 'scope']
    case 'confirmTotp':
      return ['otp']
    default:
      return []
  }
}

export function problemText(l: AccountLabels, error: unknown): string {
  if (error instanceof DOMException && ['NotAllowedError', 'AbortError'].includes(error.name))
    return l.canceled
  if (error && typeof error === 'object') {
    const { status, code, reason } = error as Record<string, unknown>
    if (!status && (code === 'unsupported' || code === 'canceled')) return l[code]
    if (typeof reason === 'string' && reason)
      return Object.hasOwn(l.problems, reason) ? (l.problems[reason] ?? reason) : reason
    if (typeof code === 'string' && Object.hasOwn(l.problems, code))
      return l.problems[code] ?? l.error
  }
  return l.error
}
