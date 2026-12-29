// SPDX-License-Identifier: Apache-2.0
import type { AccountState, ProfileChange } from '#ui/accounts'

export function readLegacyChange(change: ProfileChange) {
  return 'name' in change ? change.name : change.picture
}

export function saveProfileChanges(state: AccountState, change: ProfileChange) {
  return [
    state.saveProfile(change),
    state.saveProfile({ firstName: 'Ada' }),
    state.saveProfile({ lastName: null }),
  ]
}
