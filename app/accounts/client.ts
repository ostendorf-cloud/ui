// SPDX-License-Identifier: Apache-2.0
import createClient from 'openapi-fetch'
import type { components, paths } from './api'

export type Schema = components['schemas']
export interface AccountConfig {
  mount: string
  csrfCookie: string
  providerReturnPath?: string
  returnTo?: string
  fetch?: (request: Request) => Promise<Response>
  /** Navigate the browser to the authorization URL and return the backend callback response. */
  authorize?: (url: string) => Promise<Response>
  credential?: typeof browserCredential
}

export class AccountError extends Error {
  constructor(
    public status: number,
    public code = '',
    public reason = '',
  ) {
    super('Account request failed')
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

export function accountClient(config: AccountConfig, signal?: AbortSignal) {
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
          schemaPath === '/v1/sessions/current'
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
