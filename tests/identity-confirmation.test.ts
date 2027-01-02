// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { effectScope } from 'vue'
import { english } from '../.playground/app/accounts/labels.ts'
import { identityFlow, useIdentityConfirmation } from '../app/accounts/confirmation.ts'
import {
  checkedInput,
  prepareProvider,
  takeProviderReturn,
  type ProviderResume,
} from '../app/accounts/provider.ts'
import type { Schema, MobileConfig } from '../app/accounts/client.ts'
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
