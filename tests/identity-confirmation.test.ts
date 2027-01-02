// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { effectScope } from 'vue'
import { english } from '../.playground/app/accounts/labels.ts'
import {
  identityFlow,
  recentDeletion,
  useIdentityConfirmation,
} from '../app/accounts/confirmation.ts'
import {
  checkedInput,
  prepareProvider,
  takeProviderReturn,
  type ProviderResume,
} from '../app/accounts/provider.ts'
import { AccountError, type Schema, type MobileConfig } from '../app/accounts/client.ts'
import { problemText, type Snapshot } from '../app/accounts/actions.ts'
import type { Router } from 'vue-router'

const operation = 'create_api_key'
const account = 'demo'
const challenge = 'a'.repeat(43)
const expiresAt = new Date(Date.now() + 300000).toISOString()
const resume = (): ProviderResume => ({
  account,
  operation,
  challenge,
  expiresAt,
  input: { name: 'report' },
})
class Refusal extends Error {
  code = 'fresh_authentication_required'
}
const canceled = { code: 'canceled' }
const stale = { code: 'oidc_stale' }

test('flat input counts UTF-8 bytes and rejects unsafe keys and nested values', () => {
  const name = 'ä'.repeat(1018) + 'a'
  assert.deepEqual(checkedInput({ name }), { name })
  for (const value of [
    { name: name + 'a' },
    { a: 1 },
    { a: {} },
    [],
    null,
    { constructor: 'x' },
    { prototype: 'x' },
    { ['__proto__']: 'x' },
    new Date(),
  ])
    assert.throws(() => checkedInput(value), { code: 'invalid' })
})
function mobile(totp = false) {
  const controller = new AbortController()
  const prompts: (string | undefined)[] = []
  const reads: string[] = []
  let id = account
  const config: MobileConfig = {
    mount: 'https://demo.example',
    mobile: {
      signal: controller.signal,
      async signOut() {},
      async verify(_, provider) {
        prompts.push(provider)
        return { challenge, expiresAt }
      },
    },
    async fetch(request) {
      const path = new URL(request.url).pathname
      reads.push(path)
      switch (path) {
        case '/v1/sign-in-methods':
          return Response.json({
            passkey: true,
            providers: [{ id: 'demo', display_name: 'Example' }],
          })
        case '/v1/sessions/current':
          return id
            ? Response.json({ id })
            : Response.json({ code: 'unauthorized' }, { status: 401 })
        case '/v1/accounts/current/sign-in-methods':
          return Response.json({
            password_set: true,
            totp_enabled: totp,
            identities: { items: [{ provider: { id: 'demo' } }] },
          })
        case '/v1/accounts/current/passkeys':
          return Response.json({ items: [{}] })
        default:
          throw Error(path)
      }
    },
  }
  return {
    config,
    prompts,
    reads,
    controller,
    switchTo: (next: string) => {
      id = next
    },
  }
}
type Proof = Schema['CredentialProof']
for (const method of ['password', 'passkey', 'provider:demo']) {
  for (const totp of [false, true]) {
    test(method + ' with authenticator ' + totp, async () => {
      const { config, prompts, reads } = mobile(totp)
      const { state, run } = useIdentityConfirmation(config, { operation })
      assert.equal(await run(async () => 42), 42)
      assert.deepEqual(reads, [])
      const writes: Proof[] = []
      const done = run(async (proof) => {
        writes.push(proof)
        if (writes.length === 1) throw new Refusal()
        if (totp && !proof.totp_code) throw { status: 401 }
        return 42
      })
      await setImmediate()
      assert.deepEqual(
        state.choices.map((c) => c.id),
        ['passkey', 'provider:demo', 'password'],
      )
      await state.confirm(method, { currentPassword: 'example', otp: '123456' })
      if (totp && method !== 'password') {
        assert.equal(state.view, 'code')
        await state.confirm('code', { otp: '123456' })
      }
      assert.equal(await done, 42)
      assert.equal(state.open, false)
      const proof = method === 'password' ? { current_password: 'example' } : { challenge }
      assert.deepEqual(writes, [
        {},
        ...(method === 'passkey' && totp ? [{ challenge }] : []),
        { ...proof, ...(totp ? { totp_code: '123456' } : {}) },
      ])
      assert.deepEqual(
        prompts,
        method === 'password' ? [] : [method === 'passkey' ? undefined : 'demo'],
      )
    })
  }
}
test('a session lost during a passkey prompt closes confirmation', async () => {
  const { config, switchTo } = mobile(true)
  const { state, run } = useIdentityConfirmation(config, { operation })
  const result = run(async (proof) => {
    if (!proof.challenge) throw new Refusal()
    throw { code: 'unauthorized' }
  })
  await setImmediate()
  switchTo('')
  await state.confirm('passkey')
  await assert.rejects(result, { code: 'unauthorized' })
  assert.equal(state.open, false)
})
test('concurrent run, dismissal, abort and scope disposal cancel without another write', async () => {
  for (const exit of ['dismiss', 'abort', 'dispose']) {
    const { config, controller } = mobile()
    const scope = effectScope()
    const { state, run } = scope.run(() => useIdentityConfirmation(config, { operation }))!
    let count = 0
    const send = async () => {
      count++
      throw new Refusal()
    }
    const result = run(send)
    await assert.rejects(run(send), canceled)
    await setImmediate()
    if (exit === 'abort') controller.abort()
    else if (exit === 'dispose') scope.stop()
    else state.dismiss()
    await assert.rejects(result, canceled)
    assert.equal(count, 1)
    assert.equal(state.open, false)
    scope.stop()
  }
})
test('return matches operation, account and time and cannot be replayed', async () => {
  const { config } = mobile(true)
  const value = resume()
  let sends = 0
  const send = async (proof: Proof) => {
    sends++
    assert.deepEqual(proof, { challenge, recovery_code: 'code' })
  }
  const flow = useIdentityConfirmation(config, { operation, resume: value })
  const done = flow.run(send)
  await setImmediate()
  assert.equal(flow.state.view, 'code')
  await flow.state.confirm('code', { recovery: 'code' })
  await done
  for (const invalid of [
    value,
    { ...value, account: 'other' },
    { ...value, expiresAt: '2000-01-01' },
    { ...value, operation: 'change_password' as const },
  ]) {
    await assert.rejects(
      useIdentityConfirmation(config, { operation, resume: invalid }).run(send),
      stale,
    )
  }
  assert.equal(sends, 1)
})
test('a rejected return without authenticator leads back to the choices', async () => {
  const { config } = mobile()
  const old = 'b'.repeat(43)
  const writes: Proof[] = []
  const { state, run } = useIdentityConfirmation(config, {
    operation,
    resume: { ...resume(), challenge: old },
  })
  const done = run(async (proof) => {
    writes.push(proof)
    if (proof.challenge === old) throw { status: 401 }
    return 42
  })
  await setImmediate()
  assert.equal(state.open, true)
  assert.equal(state.view, 'choices')
  assert.equal(state.pending, false)
  assert.deepEqual(state.problem, { status: 401 })
  await state.confirm('code')
  assert.deepEqual(writes, [{ challenge: old }])
  await state.confirm('passkey')
  assert.equal(await done, 42)
  assert.equal(state.open, false)
  assert.deepEqual(writes, [{ challenge: old }, { challenge }])
})
test('expired passkey is discarded before retry', async () => {
  const flow = identityFlow()
  let writes = 0
  const result = flow.run({
    command: { action: operation, proof: operation },
    method: 'passkey',
    api: {
      async verify() {
        return { challenge, expiresAt: '2000-01-01' }
      },
      async current() {
        return account
      },
    },
    snapshot: async () => ({ passkeys: [{}], offered: { providers: [] }, methods: {} }) as Snapshot,
    send: async () => {
      writes++
    },
  })
  await setImmediate()
  assert.equal(flow.state.view, 'choices')
  assert.deepEqual((flow.state.problem as Error & { code: string }).code, 'oidc_stale')
  flow.state.dismiss()
  await assert.rejects(result, canceled)
  assert.equal(writes, 0)
})
test('provider return validates storage and hands out app input only once', async () => {
  const path = '/return'
  const router = {
    isReady: async () => {},
    currentRoute: { value: { path, fullPath: path } },
  } as Router
  const storage = new Map<string, string>()
  const location = new URL('https://demo.example/return')
  Object.assign(globalThis, {
    window: {},
    document: { cookie: '' },
    location,
    sessionStorage: {
      getItem: (key: string) => storage.get(key),
      removeItem: (key: string) => storage.delete(key),
    },
  })
  const config = {
    mount: '/auth',
    providerReturnPath: path,
    csrfCookie: 'csrf',
    fetch: async () =>
      Response.json(
        { kind: 'credential', operation, challenge, expires_at: expiresAt },
        { status: 202 },
      ),
  }
  const intent = {
    account,
    path,
    attempt: '01942ae0-65ad-7111-8111-123456789abc',
    flow: 'verify',
    action: operation,
    input: { name: 'report' },
    expires: Date.now() + 60000,
  }
  async function read(changes = {}) {
    storage.set('accounts:provider:/auth', JSON.stringify({ ...intent, ...changes }))
    return (await takeProviderReturn(router, config))!
  }
  const first = await read()
  assert.deepEqual(first.resume?.input, intent.input)
  assert.equal(first.resume, undefined)
  assert.throws(() => first.consume(config), stale)
  const second = await read()
  assert.throws(() => second.consume(config), stale)
  assert.equal(second.resume, undefined)
  for (const change of [
    { expires: 1 },
    { input: { nested: [] } },
    { action: 'deletion' },
    { flow: 'link' },
  ]) {
    const invalid = await read(change)
    assert.equal(invalid.resume, undefined)
    assert.ok(invalid.consume(config).error)
  }
  assert.throws(
    () =>
      prepareProvider(
        config,
        new AbortController().signal,
        { action: 'deletion' },
        'verify',
        account,
        {},
      ),
    { code: 'invalid' },
  )
})

test('app errors use translated codes or a readable fallback', () => {
  const labels = { ...english, problems: { fresh_authentication_required: 'Confirm' } }
  Object.defineProperty(labels.problems, 'missing', { value: undefined })
  assert.equal(problemText(labels, new Refusal()), 'Confirm')
  assert.equal(problemText(labels, { code: 'missing' }), labels.error)
  assert.equal(problemText(labels, { reason: 'missing' }), 'missing')
})

const provider = { id: 'demo', display_name: 'Example' }
type Methods = {
  password?: boolean
  passkey?: boolean
  linked?: string
  totp?: boolean
  required?: boolean
}
function deletionSnapshot(o: Methods = {}) {
  return {
    account: { id: account, email: 'reader@example.com' },
    offered: { providers: [provider] },
    keys: [],
    passkeys: o.passkey ? [{}] : [],
    methods: {
      password_set: !!o.password,
      totp_enabled: !!o.totp,
      identities: { items: o.linked ? [{ provider: { id: o.linked } }] : [] },
    },
    deletion: { email_confirmation_required: o.required ?? true, pending: false },
  } as unknown as Snapshot
}
function requestDeletion(
  s: Snapshot,
  send: (proof: Proof) => Promise<string | undefined>,
  signOut: () => Promise<string | undefined> = async () => 'signed out',
) {
  const flow = identityFlow()
  let handoffs = 0
  const done = flow.run<string | undefined>({
    command: { action: 'deletion', proof: 'deletion' },
    api: { verify: async () => ({ challenge, expiresAt }), current: async () => account },
    snapshot: async () => s,
    send,
    async opening() {
      handoffs++
    },
    signOut,
  })
  return { ...flow, done, handoffs: () => handoffs }
}
const tooOld = () => new AccountError(403, 'fresh_authentication_required')

test('a recent sign-in sends one empty proof and never opens the dialog', async () => {
  for (const s of [
    deletionSnapshot(),
    deletionSnapshot({ totp: true }),
    deletionSnapshot({ linked: 'retired' }),
  ]) {
    const writes: Proof[] = []
    let answer = (_: string | undefined) => {}
    const { state, done, handoffs } = requestDeletion(s, (proof) => {
      writes.push(proof)
      return new Promise((resolve) => (answer = resolve))
    })
    await setImmediate()
    assert.deepEqual([writes, state.open, handoffs()], [[{}], false, 0])
    answer('pending')
    assert.equal(await done, 'pending')
  }
  const changed = requestDeletion(deletionSnapshot(), async () => undefined)
  assert.equal(await changed.done, undefined)
  assert.equal(changed.state.open, false)
})
test('every available method asks for its proof before the request', async () => {
  for (const [method, options] of [
    ['password', { password: true }],
    ['passkey', { passkey: true }],
    ['provider:demo', { linked: 'demo' }],
  ] as const) {
    for (const totp of [false, true]) {
      const s = deletionSnapshot({ ...options, totp })
      assert.equal(recentDeletion(s), false)
      const writes: Proof[] = []
      const { state, done } = requestDeletion(s, async (proof) => {
        writes.push(proof)
        if (totp && !proof.totp_code) throw new AccountError(401, 'unauthorized')
        return 'pending'
      })
      await setImmediate()
      assert.deepEqual(writes, [])
      assert.equal(state.open, true)
      assert.deepEqual(
        state.choices.map((c) => c.id),
        [method],
      )
      await state.confirm(method, { currentPassword: 'example', otp: '123456' })
      if (state.view === 'code') await state.confirm('code', { otp: '123456' })
      assert.equal(await done, 'pending')
      assert.ok(writes.every((proof) => proof.current_password || proof.challenge))
    }
  }
})
test('missing data or immediate deletion is refused without a request', async () => {
  const { methods: _methods, ...unknownMethods } = deletionSnapshot()
  const { deletion: _deletion, ...unknownMode } = deletionSnapshot()
  for (const s of [unknownMethods, unknownMode, deletionSnapshot({ required: false })]) {
    let writes = 0
    const { state, done } = requestDeletion(s, async () => {
      writes++
      return 'pending'
    })
    await assert.rejects(done, tooOld())
    assert.deepEqual([writes, state.open], [0, false])
  }
})
test('only the exact refusal of an old sign-in offers to sign in again', async () => {
  for (const error of [
    new AccountError(400, 'invalid'),
    new AccountError(409, 'deletion_refused', 'last_owner'),
    new AccountError(401, 'fresh_authentication_required'),
    new AccountError(400, 'fresh_authentication_required'),
    new AccountError(403, 'forbidden'),
    new AccountError(429, 'limited'),
  ]) {
    const { state, done } = requestDeletion(deletionSnapshot(), async () => {
      throw error
    })
    await assert.rejects(done, (thrown) => thrown === error)
    assert.equal(state.open, false)
  }
})
test('an old sign-in is signed out once and the deletion is not repeated', async () => {
  let writes = 0
  let exits = 0
  const send = async () => {
    writes++
    throw tooOld()
  }
  const canceledFlow = requestDeletion(deletionSnapshot({ totp: true }), send, async () => {
    exits++
    return ''
  })
  await setImmediate()
  const { state } = canceledFlow
  assert.deepEqual([state.view, state.open, state.totp], ['reauthenticate', true, false])
  assert.equal(canceledFlow.handoffs(), 1)
  await state.confirm('password', { currentPassword: 'example' })
  state.dismiss()
  await assert.rejects(canceledFlow.done, canceled)
  assert.deepEqual([state.view, state.open, writes, exits], ['choices', false, 1, 0])

  const failure = new AccountError(500)
  const retried = requestDeletion(deletionSnapshot(), send, async () => {
    if (++exits === 1) throw failure
    return 'signed out'
  })
  await setImmediate()
  await retried.state.confirm('reauthenticate')
  assert.deepEqual(
    [retried.state.open, retried.state.pending, retried.state.problem],
    [true, false, failure],
  )
  const first = retried.state.confirm('reauthenticate')
  retried.state.dismiss()
  await Promise.all([first, retried.state.confirm('reauthenticate')])
  assert.equal(await retried.done, 'signed out')
  assert.deepEqual([writes, exits, retried.state.view], [2, 2, 'choices'])

  const aborted = requestDeletion(deletionSnapshot(), send, async () => {
    aborted.cancel()
    return 'signed out'
  })
  await setImmediate()
  await aborted.state.confirm('reauthenticate')
  await assert.rejects(aborted.done, canceled)
  assert.equal(aborted.state.pending, false)
})
