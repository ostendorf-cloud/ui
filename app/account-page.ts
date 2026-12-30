// SPDX-License-Identifier: Apache-2.0
export const accountPath = '/account'
export const settingsPath = '/settings'

export type AccountPanel =
  | 'profile'
  | 'passkeys'
  | 'password'
  | 'second-factor'
  | 'linked-sign-ins'
  | 'api-keys'
  | 'export'
  | 'delete'

export interface AccountPanelLabel {
  label: string
  summary?: string
}
