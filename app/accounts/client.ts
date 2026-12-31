// SPDX-License-Identifier: Apache-2.0
import createClient from 'openapi-fetch'
import type { components, paths } from './api'
import type { Command } from './actions'

export type Schema = components['schemas']

interface CommonConfig {
  mount: string
  providerReturnPath?: string
  returnTo?: string
  fetch?: (request: Request) => Promise<Response>
  /** Navigate the browser to the authorization URL and return the backend callback response. */
  authorize?: (url: string) => Promise<Response>
  credential?: typeof browserCredential
}

export interface MobileConfig extends CommonConfig {
  mobile: {
    signal?: AbortSignal
    signIn?: (command: Command, signal: AbortSignal) => Promise<void>
    verify?: (
      command: Command,
      provider: string | undefined,
      signal: AbortSignal,
    ) => Promise<{ challenge: string; expiresAt?: string }>
    signOut: () => Promise<void>
  }
  fetch: (request: Request) => Promise<Response>
  csrfCookie?: never
}
export type AccountConfig = MobileConfig | (CommonConfig & { mobile?: never; csrfCookie: string })

export class AccountError extends Error {
  status: number
  code: string
  reason: string
  constructor(status: number, code = '', reason = '') {
    super('Account request failed')
    this.status = status
    this.code = code
    this.reason = reason
  }
}

export async function checkResponse(response: Response) {
  if (response.ok) return
  const problem = await response.json().catch(() => null)
  throw new AccountError(
    response.status,
    response.status !== 404 && typeof problem?.code === 'string' ? problem.code : '',
    problem?.code === 'deletion_refused' && typeof problem.reason === 'string'
      ? problem.reason
      : '',
  )
}

const codes = new Set([
  'invalid',
  'unauthorized',
  'forbidden',
  'fresh_authentication_required',
  'missing',
  'method',
  'conflict',
  'large',
  'media',
  'limited',
  'internal',
  'oidc_stale',
  'oidc_failed',
  'oidc_refused',
  'deletion_refused',
  'invitation_invalid',
  'invitation_expired',
  'invitation_revoked',
  'invitation_exhausted',
  'invitation_mismatch',
  'invitation_confirmation',
])

export async function hostCall<T>(call: (() => Promise<T>) | undefined, signal?: AbortSignal) {
  if (!call) throw new AccountError(0, 'unsupported')
  try {
    signal?.throwIfAborted()
    const result = await call()
    signal?.throwIfAborted()
    return result
  } catch (error) {
    if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError'))
      throw new DOMException('Canceled', 'AbortError')
    throw new AccountError(0)
  }
}

// The generated browser schema requires Origin. Mobile requests omit it entirely.
export function accountHeader(config: AccountConfig) {
  return config.mobile ? ({} as { Origin: string }) : { Origin: location.origin }
}

function validPath(path: string) {
  return (
    !/[\\%?#\s\u007f]|\/\/|(?:^|\/)\.{1,2}(?:\/|$)/u.test(path) &&
    Array.from(path).every((c) => c.charCodeAt(0) >= 32)
  )
}

function mobileClient(config: MobileConfig, signal?: AbortSignal) {
  const { mount, fetch: dispatch, mobile } = config
  const raw = /^https:\/\/([^/]+)(\/.*)?$/iu.exec(mount)
  if (
    !raw ||
    typeof dispatch !== 'function' ||
    raw[1]!.includes('@') ||
    !validPath(mount.slice(8)) ||
    raw[1]!.endsWith(':')
  )
    throw new TypeError('Invalid account mount')
  if (!URL.canParse(mount)) throw new TypeError('Invalid account mount')
  const base = new URL(mount)
  const prefix = base.pathname.replace(/\/$/, '') + '/'
  const lifetime =
    mobile.signal && signal ? AbortSignal.any([mobile.signal, signal]) : (mobile.signal ?? signal)
  function check(url: string) {
    const target = new URL(url)
    if (
      target.origin !== base.origin ||
      target.username ||
      target.password ||
      target.hash ||
      !target.pathname.startsWith(prefix) ||
      !validPath(target.pathname)
    )
      throw new AccountError(0)
  }
  function checkHeaders(headers: HeadersInit | undefined) {
    for (const key of new Headers(headers).keys())
      if (key !== 'accept' && key !== 'content-type') throw new AccountError(0)
  }
  const api = createClient<paths>({
    baseUrl: base.href,
    signal: lifetime,
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    async fetch(request) {
      check(request.url)
      if (
        request.credentials !== 'omit' ||
        request.redirect !== 'error' ||
        request.cache !== 'no-store'
      )
        throw new AccountError(0)
      checkHeaders(request.headers)
      const response = await hostCall(() => dispatch(request), request.signal)
      if (
        response.redirected ||
        response.type === 'opaqueredirect' ||
        (response.status >= 300 && response.status < 400)
      )
        throw new AccountError(0)
      if (response.url) check(response.url)
      if (!response.ok) {
        const problem = await response.json().catch(() => null)
        const code = response.status !== 404 && codes.has(problem?.code) ? problem.code : ''
        throw new AccountError(
          response.status,
          code,
          code === 'deletion_refused' && problem.reason === 'last_owner' ? 'last_owner' : '',
        )
      }
      return response
    },
  })
  // openapi-fetch accepts transport overrides before middleware runs. Restrict its
  // inputs here and catch decoder errors too, since they can quote response data.
  function wrap(key: string) {
    if (key === 'use' || key === 'eject')
      return () => {
        throw new AccountError(0, 'unsupported')
      }

    return async (...args: unknown[]) => {
      const offset = key === 'request' ? 1 : 0
      const method = offset ? String(args[0]).toUpperCase() : key
      const path = String(args[offset])
      const init = { ...(args[offset + 1] as Record<string, unknown>) }
      try {
        if (
          path === '/v1/sessions/logout-all' ||
          path === '/v1/sessions/logout-others' ||
          (path === '/v1/sessions' && method === 'GET')
        )
          throw new AccountError(0, 'unsupported')
        if (
          !path.startsWith('/v1/') ||
          !validPath(path) ||
          Object.keys(init).some(
            (k) =>
              !['params', 'headers', 'body', 'bodySerializer', 'parseAs', 'signal'].includes(k),
          )
        )
          throw new AccountError(0)
        const params = init.params as
          { path?: Record<string, unknown>; header?: HeadersInit } | undefined
        checkHeaders(init.headers as HeadersInit | undefined)
        checkHeaders(params?.header)
        for (const value of Object.values(params?.path ?? {}))
          if (!validPath(String(value)) || String(value).includes('/')) throw new AccountError(0)
        if (lifetime)
          init.signal = init.signal
            ? AbortSignal.any([lifetime, init.signal as AbortSignal])
            : lifetime
        const result = await Reflect.apply(Reflect.get(api, key), api, [
          ...args.slice(0, offset),
          path,
          init,
        ])
        if ((init.signal as AbortSignal | undefined)?.aborted)
          throw new DOMException('Canceled', 'AbortError')
        return result
      } catch (error) {
        if (
          (init.signal as AbortSignal | undefined)?.aborted ||
          (error instanceof DOMException && error.name === 'AbortError')
        )
          throw new DOMException('Canceled', 'AbortError')
        if (error instanceof AccountError) throw error
        throw new AccountError(0)
      }
    }
  }
  return Object.assign(
    { ...api },
    Object.fromEntries(Object.keys(api).map((key) => [key, wrap(key)])),
  )
}

export function accountClient(config: AccountConfig, signal?: AbortSignal) {
  if (config.mobile) return mobileClient(config, signal)
  const base = new URL(config.mount, location.origin)
  if (
    base.origin !== location.origin ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    !config.mount.startsWith('/') ||
    config.mount.startsWith('//')
  )
    throw new TypeError('Invalid account mount')
  const api = createClient<paths>({
    baseUrl: base.href.replace(/\/+$/, ''),
    signal,
    credentials: 'same-origin',
    mode: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    fetch: config.fetch ?? ((request) => fetch(request)),
  })
  api.use({
    onRequest({ request, schemaPath }) {
      signal?.throwIfAborted()
      if (
        request.method === 'GET' ||
        !(
          schemaPath === '/v1/oidc/results' ||
          schemaPath.startsWith('/v1/accounts/current/') ||
          schemaPath === '/v1/invitations' ||
          schemaPath === '/v1/invitations/{id}' ||
          schemaPath === '/v1/invitations/accept' ||
          schemaPath === '/v1/sessions/current' ||
          schemaPath === '/v1/sessions/logout-all' ||
          schemaPath === '/v1/sessions/logout-others'
        )
      )
        return
      const prefix = config.csrfCookie + '='
      const value = document.cookie
        .split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(prefix))
        ?.slice(prefix.length)
      if (!value && schemaPath === '/v1/oidc/results') return
      if (!value) throw new AccountError(401, 'unauthorized')
      request.headers.set('X-CSRF-Token', value)
    },
    async onResponse({ response }) {
      await checkResponse(response)
    },
  })
  return api
}

export async function browserCredential(
  options: Schema['CreationOptions'] | Schema['RequestOptions'],
) {
  const pk = globalThis.PublicKeyCredential
  if (
    !navigator.credentials ||
    !pk?.parseCreationOptionsFromJSON ||
    !pk.parseRequestOptionsFromJSON ||
    !pk.prototype.toJSON
  )
    throw new AccountError(0, 'unsupported')
  const value =
    'rp' in options.publicKey
      ? await navigator.credentials.create({
          publicKey: pk.parseCreationOptionsFromJSON(
            options.publicKey as unknown as PublicKeyCredentialCreationOptionsJSON,
          ),
        })
      : await navigator.credentials.get({
          publicKey: pk.parseRequestOptionsFromJSON(
            options.publicKey as PublicKeyCredentialRequestOptionsJSON,
          ),
        })
  if (!(value instanceof pk)) throw new AccountError(0, 'canceled')
  return value.toJSON() as unknown as Schema['Assertion'] | Schema['Attestation']
}
