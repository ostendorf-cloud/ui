// SPDX-License-Identifier: Apache-2.0
import type { AccountLabels, AccountState } from '#ui/accounts'
import type { CustomSignIn } from '#components'

type SignIn = InstanceType<typeof CustomSignIn>
declare function render(props: SignIn['$props']): void
declare const state: AccountState
declare const labels: AccountLabels
declare const emit: SignIn['$emit']
const provider = { id: 'work' }
const single = { provider, heading: 'Welcome', buttonLabel: 'Sign in' }
render({ state, labels })
render({ state, labels, destination: '/', heading: 'Welcome', divider: 'or' })
render(single)
render({
  ...single,
  provider: { ...provider, kind: 'google' },
  busy: true,
  onChoose: (id: string) => id,
})
emit('choose', 'work')
// @ts-expect-error Selection carries a string ID.
emit('choose', 1)
// @ts-expect-error A mode is required.
render({})
// @ts-expect-error The modes exclude each other.
render({ ...single, state, labels })
// @ts-expect-error Busy belongs to the single provider.
render({ state, labels, busy: true })
// @ts-expect-error Only accounts has a destination.
render({ ...single, destination: '/' })
// @ts-expect-error Only accounts has a divider.
render({ ...single, divider: 'or' })
// @ts-expect-error Accounts needs labels.
render({ state })
// @ts-expect-error Accounts needs state.
render({ labels })
// @ts-expect-error A logo kind cannot identify the provider.
render({ ...single, provider: { kind: 'google' } })
// @ts-expect-error A single provider needs a heading.
render({ provider, buttonLabel: 'Sign in' })
// @ts-expect-error A single provider needs a label.
render({ provider, heading: 'Welcome' })
