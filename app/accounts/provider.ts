// SPDX-License-Identifier: Apache-2.0
import type { Router } from 'vue-router'
import { accountClient, AccountError, type AccountConfig, type Schema } from './client.ts'
import type { Command } from './actions'

type Intent = Pick<Command, 'action' | 'target' | 'subject' | 'issuer'> & {
  flow: 'login' | 'link' | 'verify'
  account?: string
  path: string
  destination?: string
  attempt: string
  input?: Record<string, string>
  expires: number
}
type Handoff = {
  intent?: Intent
  challenge?: Schema['ReturnChallenge']
  error?: unknown
  finish?: () => Promise<void>
}
export type ProviderResume = {
  operation: Schema['CredentialOperation']
  account: string
  input: Record<string, string>
  challenge: string
  expiresAt: string
  destination?: string
}
export function checkedInput(value: unknown) {
  const invalid = new AccountError(0, 'invalid')
  if (
    !value ||
    typeof value !== 'object' ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw invalid
  const input: Record<string, string> = {}
  for (const key of Reflect.ownKeys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    if (
      typeof key !== 'string' ||
      ['__proto__', 'constructor', 'prototype'].includes(key) ||
      !descriptor?.enumerable ||
      typeof descriptor.value !== 'string'
    )
      throw invalid
    input[key] = descriptor.value
  }
  if (new TextEncoder().encode(JSON.stringify(input)).length > 2048) throw invalid
  return input
}
function providerInput(flow: Intent['flow'], action: Command['action'], input: unknown) {
  if (input === undefined) return
  if (flow !== 'verify' || action === 'deletion') throw new AccountError(0, 'invalid')
  return checkedInput(input)
}
export type ProviderReturn = {
  readonly resume?: ProviderResume
  readonly consume: (config: AccountConfig) => Handoff
}
const attemptPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const key = (config: AccountConfig) =>
  'accounts:provider:' + new URL(config.mount, location.origin).pathname.replace(/\/+$/, '')
const attempts = new Map<string, symbol>()

export function providerAccountUrl(value: unknown) {
  if (
    typeof value !== 'string' ||
    !/^https:\/\/[^/\s?#@]+(?=[/?#]|$)/i.test(value) ||
    /[\\\p{Cc}\s]/u.test(value)
  )
    return
  const url = URL.parse(value)
  if (url?.protocol === 'https:' && url.hostname && !url.username && !url.password) return url.href
}

export function matchesProviderReturnPath(pathname: string, configuredPath: string) {
  return (
    pathname === configuredPath || (configuredPath !== '/' && pathname === configuredPath + '/')
  )
}

function landing(config: AccountConfig) {
  const path = config.providerReturnPath
  if (
    !path ||
    !/^\/[a-zA-Z0-9._~/-]*$/.test(path) ||
    path.includes('//') ||
    (path.length > 1 && path.endsWith('/')) ||
    new URL(path, location.origin).pathname !== path ||
    /\/v1\/oidc\/.*\/callback$/.test(path)
  )
    throw new AccountError(0, 'unsupported')
  return path
}

function local(value: string, path: string) {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    /[\\\p{Cc}]|%2f|%5c|%25/iu.test(value)
  )
    throw new AccountError(0)
  const url = new URL(value, location.origin)
  if (
    url.origin !== location.origin ||
    url.username ||
    url.password ||
    url.pathname.startsWith('//') ||
    decodeURIComponent(url.pathname).replace(/\/+$/, '').toLowerCase() ===
      path.replace(/\/+$/, '').toLowerCase()
  )
    throw new AccountError(0)
  return url.pathname
}

export function prepareProvider(
  config: AccountConfig,
  signal: AbortSignal,
  cmd: Command,
  flow: Intent['flow'],
  account?: string,
  input?: Record<string, string>,
) {
  const stored = providerInput(flow, cmd.action, input)
  if (config.mobile) throw new AccountError(0, 'unsupported')
  if (config.authorize) return
  const name = key(config)
  const marker = Symbol()
  attempts.set(name, marker)
  sessionStorage.removeItem(name)
  const path = landing(config)
  const destination =
    config.returnTo === undefined && matchesProviderReturnPath(location.pathname, path)
      ? undefined
      : local(config.returnTo ?? location.pathname, path)
  const expires = Date.now() + 300000
  return (attempt: string | undefined, url: string): Promise<never> => {
    signal.throwIfAborted()
    if (
      !attempt ||
      !attemptPattern.test(attempt) ||
      attempts.get(name) !== marker ||
      Date.now() >= expires
    )
      throw new AccountError(0)
    const { action, target, subject, issuer } = cmd
    const intent: Intent = {
      input: stored,
      action,
      target,
      subject,
      issuer,
      account,
      flow,
      path,
      destination,
      attempt,
      expires,
    }
    sessionStorage.setItem(name, JSON.stringify(intent))
    try {
      location.assign(url)
    } catch {
      sessionStorage.removeItem(name)
      throw new AccountError(0)
    }
    return new Promise((_, reject) =>
      signal.addEventListener('abort', () => reject(signal.reason), { once: true }),
    )
  }
}

async function redeem(config: AccountConfig, intent: Intent) {
  const { attempt, expires, flow, account, action } = intent
  if (
    typeof attempt !== 'string' ||
    !attemptPattern.test(attempt) ||
    !Number.isFinite(expires) ||
    expires <= Date.now() ||
    expires > Date.now() + 300000
  )
    throw new AccountError(410, 'oidc_stale')
  if (
    (flow !== 'verify' && (typeof intent.target !== 'string' || !intent.target)) ||
    (flow === 'login'
      ? action !== 'provider' || account !== undefined
      : typeof account !== 'string' ||
        !account ||
        (flow === 'link' ? action !== 'link_oidc' : flow !== 'verify'))
  )
    throw new AccountError(0)
  const { response, data } = await accountClient(config).POST('/v1/oidc/results', {
    params: { header: { Origin: location.origin } },
    body: { attempt_id: attempt },
  })
  if (response.status === 204 && flow === 'link') return
  if (
    response.status === 200 &&
    flow === 'login' &&
    data &&
    'id' in data &&
    typeof data.id === 'string' &&
    data.id &&
    typeof data.email === 'string' &&
    data.email &&
    !('challenge' in data) &&
    !('kind' in data)
  ) {
    intent.account = data.id
    return
  }
  if (response.status === 202 && flow !== 'link' && data && 'kind' in data) {
    const kind = flow === 'login' ? 'login' : action === 'deletion' ? 'deletion' : 'credential'
    if (
      data.kind === kind &&
      data.operation === (kind === 'credential' ? action : undefined) &&
      typeof data.challenge === 'string' &&
      /^[A-Za-z0-9_-]{43}$/.test(data.challenge) &&
      typeof data.expires_at === 'string' &&
      Date.parse(data.expires_at) > Date.now()
    )
      return data
  }
  throw new AccountError(0)
}

export async function takeProviderReturn(
  router: Router,
  config: AccountConfig,
): Promise<ProviderReturn | undefined> {
  if (
    config.mobile ||
    typeof window === 'undefined' ||
    !config.providerReturnPath ||
    config.authorize
  )
    return
  await router.isReady()
  const path = landing(config)
  if (!matchesProviderReturnPath(location.pathname, path)) return
  const name = key(config)
  let marker: symbol | undefined
  let handoff: Handoff | undefined = {}
  const result: ProviderReturn = {
    get resume() {
      const intent = handoff?.intent
      const proof = handoff?.challenge
      if (
        !intent?.input ||
        !proof?.operation ||
        !intent.account ||
        attempts.get(name) !== marker ||
        !matchesProviderReturnPath(location.pathname, path) ||
        intent.expires <= Date.now() ||
        Date.parse(proof.expires_at) <= Date.now()
      )
        return
      handoff = undefined
      return {
        operation: proof.operation,
        account: intent.account,
        input: intent.input,
        challenge: proof.challenge,
        expiresAt: proof.expires_at,
        destination: intent.destination,
      }
    },
    consume(current) {
      const value = handoff
      handoff = undefined
      if (
        !value ||
        value.intent?.input ||
        (marker && attempts.get(name) !== marker) ||
        key(current) !== name ||
        current.providerReturnPath !== path ||
        !matchesProviderReturnPath(location.pathname, path)
      )
        throw new AccountError(410, 'oidc_stale')
      return value
    },
  }
  let cleaned = false
  try {
    const route = router.currentRoute.value
    if (location.search || location.hash || route.fullPath !== route.path) {
      if (
        (await router.replace({ path: route.path, query: {}, hash: '' })) ||
        !matchesProviderReturnPath(location.pathname, path) ||
        location.search ||
        location.hash
      )
        throw new AccountError(0)
    }
    cleaned = true
    const raw = sessionStorage.getItem(name)
    if (!raw) return
    sessionStorage.removeItem(name)
    marker = Symbol()
    attempts.set(name, marker)
    const intent: Intent = JSON.parse(raw)
    if (intent.path !== path) throw new AccountError(0)
    intent.input = providerInput(intent.flow, intent.action, intent.input)
    if (intent.destination !== undefined) {
      const destination = local(intent.destination, path)
      intent.destination = destination
      handoff.finish = async () => {
        if (!matchesProviderReturnPath(location.pathname, path)) return
        const base = router.options.history.base.replace(/\/$/, '')
        const target = local(destination, path).slice(base.length)
        if (
          !target.startsWith('/') ||
          target.startsWith('//') ||
          router.resolve(target).href !== destination
        )
          throw new AccountError(0)
        if (await router.replace(target)) throw new AccountError(0)
      }
    }
    handoff.challenge = await redeem(config, intent)
    handoff.intent = intent
  } catch (error) {
    if (!cleaned) {
      try {
        sessionStorage.removeItem(name)
      } catch {
        /* Storage is unavailable. */
      }
    }
    handoff.error =
      error instanceof AccountError && error.code === 'oidc_refused'
        ? new AccountError(0, 'canceled')
        : error || new AccountError(0)
  }
  return result
}
