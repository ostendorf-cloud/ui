// SPDX-License-Identifier: Apache-2.0
import type { Schema } from './client'

export interface AccountActions {
  deletion?: boolean
  apiKeys?: boolean
  totpSetup?: boolean
  confirmationMail?: boolean
}
export type Operation = Schema['CredentialOperation'] | 'deletion'
export type Action =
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
  detail?: string
  proof?: Operation
}
export type Field =
  'email' | 'password' | 'newPassword' | 'currentPassword' | 'name' | 'scope' | 'otp' | 'recovery'
export type AccountLabels = Record<
  | Action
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
> & { problems: Record<string, string> }
export type Snapshot = {
  offered: Schema['OfferedMethods']
  account?: Schema['Account']
  methods?: Schema['AccountMethods']
  keys: Schema['APIKey'][]
  passkeys: Schema['Passkey'][]
}
export function commands(s: Snapshot, actions: AccountActions, mail?: 'reset' | 'confirmEmail') {
  const list: Command[] = []
  const add = (action: Action, target?: string, detail?: string, subject?: string) =>
    list.push({ action, target, detail, subject })
  const change = (action: Operation, target?: string, detail?: string, subject?: string) =>
    list.push({ action, proof: action, target, detail, subject })
  const { offered, methods } = s
  if (mail === 'reset' && offered.password_reset) add(mail)
  if (mail === 'confirmEmail' && actions.confirmationMail !== false) add(mail)
  if (!methods) {
    if (offered.password) add('login')
    if (offered.signup) add('signup')
    if (offered.password_reset) add('resetRequest')
    if (offered.passkey) add('passkey')
    for (const p of offered.providers) add('provider', p.id, p.display_name)
    return list.map((c) => Object.freeze(c))
  }
  add('logout')
  if (offered.password) change('change_password')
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
  for (const p of offered.providers) change('link_oidc', p.id, p.display_name)
  for (const identity of methods.identities.items) {
    const p = identity.provider
    if (identity.removable && p && offered.providers.some((v) => v.id === p.id))
      change(
        'unlink_oidc',
        p.id,
        [p.display_name, identity.email ?? identity.subject].join(' · '),
        identity.subject,
      )
  }
  if (actions.apiKeys !== false) {
    change('create_api_key')
    for (const key of s.keys) add('revoke', key.id, [key.name, key.scope].join(' · '))
  }
  if (actions.deletion !== false) change('deletion')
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
