// SPDX-License-Identifier: Apache-2.0
import english from './confirmation.en-US.json' with { type: 'json' }
import german from './confirmation.de-DE.json' with { type: 'json' }
export type AccountConfirmationLabels = typeof english
export const accountConfirmationLabels = { 'en-US': english, 'de-DE': german } satisfies Record<
  string,
  AccountConfirmationLabels
>
