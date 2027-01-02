// SPDX-License-Identifier: Apache-2.0
import english from './confirmation.en-US.json' with { type: 'json' }
import german from './confirmation.de-DE.json' with { type: 'json' }
type Labels = typeof english
type Optional = 'signInAgain' | 'signInAgainText'
export type AccountConfirmationLabels = Omit<Labels, Optional> & Partial<Pick<Labels, Optional>>
export const accountConfirmationLabels = { 'en-US': english, 'de-DE': german } satisfies Record<
  string,
  AccountConfirmationLabels
>
