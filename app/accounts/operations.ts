// SPDX-License-Identifier: Apache-2.0
import {
  accountClient,
  accountHeader,
  hostCall,
  AccountError,
  browserCredential,
  checkResponse,
  type AccountConfig,
  type Schema,
} from './client.ts'
import { prepareProvider, providerAccountUrl } from './provider.ts'
import type {
  AccountActions,
  Command,
  Field,
  Snapshot,
  ProfileAccount,
  ProfileSaveInput,
} from './actions'

export type Values = Partial<Record<Field, string>>
export type Result = {
  expiresAt?: string
  mailSent?: boolean
  challenge?: string
  setup?: string
  codes?: string[]
  secret?: string
}
type Proof = Schema['CredentialProof']
const loopback = ['localhost', '127.0.0.1', '[::1]']

const maxMobilePages = 100

export function hostAction(cmd: Command) {
  return [
    'login',
    'provider',
    'passkey',
    'mailLogin',
    'mailRequest',
    'signup',
    'link_oidc',
    'complete',
  ].includes(cmd.action)
}

export function operations(
  config: AccountConfig,
  signal: AbortSignal,
  withProfile = false,
  withDeletion = () => false,
) {
  const api = accountClient(config, signal)
  const header = accountHeader(config)
  const params = { header }
  const credential: typeof browserCredential = config.mobile
    ? (options) => {
        const create = config.credential
        return hostCall(create && (() => create(options)), signal)
      }
    : (config.credential ?? browserCredential)
  const profilePath = '/v1/accounts/current/profile'
  const picturePath = '/v1/accounts/current/profile/picture'
  async function pages<T>(read: (cursor?: string) => Promise<{ items: T[]; next_cursor: string }>) {
    const items: T[] = []
    const seen = config.mobile ? new Set<string>() : undefined
    let cursor: string | undefined
    do {
      const page = await read(cursor)
      cursor = page.next_cursor
      if (seen && cursor) {
        if (typeof cursor !== 'string' || seen.has(cursor) || seen.size >= maxMobilePages - 1)
          throw new AccountError(0)
        seen.add(cursor)
      }
      items.push(...page.items)
    } while (cursor)
    return items
  }

  async function identity(profile: Schema['Profile']): Promise<ProfileAccount> {
    const { account_id: id, email, display_name, picture_version: version } = profile
    const account: ProfileAccount = {
      id,
      email,
      displayName: display_name ?? undefined,
      pictureVersion: version ?? undefined,
      ...(profile.first_name !== undefined && { firstName: profile.first_name }),
      ...(profile.last_name !== undefined && { lastName: profile.last_name }),
    }
    const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
    if (!version || !uuid.test(version) || !uuid.test(id)) return account
    if (!config.fetch) {
      const base = new URL(config.mount, location.origin)
      account.pictureUrl = new URL(
        base.href.replace(/\/+$/, '') + '/v1/accounts/' + id + '/pictures/' + version,
      ).href
    } else {
      // An injected transport can serve pictures outside the browser's image loader.
      try {
        const { data } = await api.GET('/v1/accounts/{account_id}/pictures/{picture_version}', {
          params: { path: { account_id: id, picture_version: version } },
          parseAs: 'blob',
        })
        if (data?.type === 'image/jpeg' && data.size <= 256 * 1024)
          account.pictureUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result))
            reader.onerror = () => reject(reader.error)
            reader.readAsDataURL(data)
          })
      } catch (error) {
        if (error instanceof AccountError && error.status === 401) throw error
      }
    }
    return account
  }
  async function saveProfile(change: ProfileSaveInput) {
    if (!('picture' in change)) {
      const body = {
        display_name: change.name,
        first_name: change.firstName,
        last_name: change.lastName,
      }
      return identity((await api.PUT(profilePath, { params, body })).data!)
    }
    if (!change.picture) return identity((await api.DELETE(picturePath, { params })).data!)
    return identity(
      (
        await api.PUT(picturePath, {
          params,
          body: change.picture,
          headers: { 'Content-Type': change.picture.type },
          bodySerializer: (body) => body,
        })
      ).data!,
    )
  }
  const deletionPath = '/v1/accounts/current/deletion'
  async function deletionStatus() {
    try {
      const { data } = await api.GET(deletionPath)
      if (
        typeof data?.email_confirmation_required === 'boolean' &&
        typeof data.pending === 'boolean'
      )
        return data
    } catch (error) {
      if (!(error instanceof AccountError && [404, 405].includes(error.status))) throw error
    }
  }
  async function load(
    actions: AccountActions,
    allowAnonymous = false,
    onAccount?: (account: Schema['Account']) => void,
  ): Promise<Snapshot> {
    const offered = (await api.GET('/v1/sign-in-methods')).data!
    const snapshot: Snapshot = { offered, keys: [], passkeys: [] }
    try {
      snapshot.account = (await api.GET('/v1/sessions/current')).data!
      if (withProfile) {
        const profile = (await api.GET(profilePath)).data!
        if (profile.account_id !== snapshot.account.id) throw new AccountError(401)
        snapshot.account = await identity(profile)
      }
      onAccount?.(snapshot.account)
      const identities = await pages(async (cursor) => {
        const { data } = await api.GET('/v1/accounts/current/sign-in-methods', {
          params: { query: { cursor } },
        })
        snapshot.methods = data!
        return data!.identities
      })
      snapshot.methods!.identities.items = identities.map(({ account_url, ...item }) => {
        const url = providerAccountUrl(account_url)
        return url ? { ...item, account_url: url } : item
      })
      if (offered.passkey)
        snapshot.passkeys = await pages(
          async (cursor) =>
            (await api.GET('/v1/accounts/current/passkeys', { params: { query: { cursor } } }))
              .data!,
        )
      if (actions.apiKeys !== false)
        snapshot.keys = await pages(
          async (cursor) =>
            (await api.GET('/v1/accounts/current/api-keys', { params: { query: { cursor } } }))
              .data!,
        )
      if (withDeletion() && actions.deletion !== false) snapshot.deletion = await deletionStatus()
      return snapshot
    } catch (error) {
      if (
        error instanceof AccountError &&
        error.status === 401 &&
        (!config.mobile || (allowAnonymous && !snapshot.account))
      )
        return { offered, keys: [], passkeys: [] }
      throw error
    }
  }

  async function callback(
    start: Schema['Authorization'],
    expected: 200 | 202 | 204,
    redirect: ReturnType<typeof prepareProvider>,
  ): Promise<Result> {
    signal.throwIfAborted()
    const url = new URL(start.authorization_url)
    const secure =
      url.protocol === 'https:' ||
      (url.protocol === 'http:' &&
        [location.hostname, url.hostname].every((host) => loopback.includes(host)))
    if (!secure || url.username || url.password) throw new AccountError(0)
    if (redirect) return redirect(start.attempt_id, url.href)
    if (!config.authorize) throw new AccountError(0, 'unsupported')
    const response = await config.authorize(url.href)
    await checkResponse(response)
    if (response.status === 202 && expected !== 204) {
      const { challenge, expires_at } = await response.json()
      if (typeof challenge === 'string' && challenge) return { challenge, expiresAt: expires_at }
    }
    if (response.status !== expected || expected === 202) throw new AccountError(0)
    return {}
  }

  async function verify(
    cmd: Command,
    account: string | undefined,
    provider?: string,
    input?: Record<string, string>,
  ): Promise<Result> {
    if (config.mobile) {
      const verify = config.mobile.verify
      const result = await hostCall(verify && (() => verify(cmd, provider, signal)), signal)
      if (!result?.challenge) throw new AccountError(0)
      return { challenge: result.challenge, expiresAt: result.expiresAt }
    }
    const operation = cmd.proof!
    const deleting = operation === 'deletion'
    if (provider) {
      const redirect = prepareProvider(config, signal, cmd, 'verify', account, input)
      const choice = redirect ? { provider, redirect: true } : { provider }
      const start = deleting
        ? await api.POST('/v1/accounts/current/deletion/oidc/start', { params, body: choice })
        : await api.POST('/v1/accounts/current/credential-changes/oidc/start', {
            params,
            body: { ...choice, operation },
          })
      return callback(start.data!, 202, redirect)
    }
    const start = deleting
      ? await api.POST('/v1/accounts/current/deletion/passkeys/begin', { params })
      : await api.POST('/v1/accounts/current/credential-changes/passkeys/begin', {
          params,
          body: { operation },
        })
    const body = (await credential(start.data!)) as Schema['Assertion']
    const finish = deleting
      ? await api.POST('/v1/accounts/current/deletion/passkeys/finish', { params, body })
      : await api.POST('/v1/accounts/current/credential-changes/passkeys/finish', { params, body })
    return { challenge: finish.data!.challenge, expiresAt: finish.data!.expires_at }
  }

  async function run(
    cmd: Command,
    v: Values,
    proof: Proof,
    token: string,
    account?: string,
    invited_signup?: Schema['InvitedSignup'],
  ): Promise<Result & { accountId?: string }> {
    const id = cmd.target!
    const email = v.email!
    const password = v.password ?? v.newPassword!
    if (config.mobile) {
      if (cmd.action === 'logout') {
        await hostCall(config.mobile.signOut)
        return {}
      }
      if (hostAction(cmd)) {
        const signIn = config.mobile.signIn
        await hostCall(signIn && (() => signIn(cmd, signal)), signal)
        return {}
      }
      if (cmd.action === 'register_passkey' && !config.credential)
        throw new AccountError(0, 'unsupported')
    }
    switch (cmd.action) {
      case 'mailRequest':
        await api.POST('/v1/email-sign-ins', { params, body: { email, invited_signup } })
        break
      case 'mailLogin': {
        const { data } = await api.POST('/v1/email-sign-ins/confirm', { params, body: { token } })
        return 'challenge' in data! ? data : { accountId: data!.id }
      }
      case 'signup':
        await api.POST('/v1/accounts', { params, body: { email, password, invited_signup } })
        break
      case 'login': {
        const { data } = await api.POST('/v1/sessions', { params, body: { email, password } })
        return 'challenge' in data! ? data : {}
      }
      case 'complete': {
        const { data } = await api.POST('/v1/sessions/complete', {
          params,
          body: { ...proof, challenge: token },
        })
        return { accountId: data?.id }
      }
      case 'logout':
        await api.DELETE('/v1/sessions/current', { params })
        break
      case 'change_password':
        await api.POST('/v1/accounts/current/password', {
          params,
          body: { ...proof, new_password: password },
        })
        break
      case 'sendMail':
        await api.POST('/v1/accounts/current/email-confirmation', { params })
        break
      case 'confirmEmail':
        await api.POST('/v1/email-confirmations/confirm', { params, body: { token } })
        break
      case 'resetRequest':
        await api.POST('/v1/password-resets', { params, body: { email } })
        break
      case 'reset':
        await api.POST('/v1/password-resets/confirm', {
          params,
          body: { token, newPassword: password },
        })
        break
      case 'setup_totp': {
        const { data } = await api.POST('/v1/accounts/current/totp-enrollments', {
          params,
          body: proof,
        })
        return { setup: data!.provisioning_uri }
      }
      case 'confirmTotp': {
        const { data } = await api.POST('/v1/accounts/current/totp-enrollments/confirm', {
          params,
          body: { totp_code: v.otp! },
        })
        return { codes: data!.recovery_codes }
      }
      case 'regenerate_codes': {
        const { data } = await api.POST('/v1/accounts/current/totp/recovery-codes', {
          params,
          body: proof,
        })
        return { codes: data!.recovery_codes }
      }
      case 'disable_totp':
        await api.POST('/v1/accounts/current/totp/disable', { params, body: proof })
        break
      case 'create_api_key': {
        const { data } = await api.POST('/v1/accounts/current/api-keys', {
          params,
          body: { ...proof, name: v.name!, scope: v.scope! },
        })
        return { secret: data!.secret }
      }
      case 'revoke':
        await api.DELETE('/v1/accounts/current/api-keys/{id}', { params: { header, path: { id } } })
        break
      case 'passkey': {
        const start = await api.POST('/v1/sessions/passkeys/begin', { params })
        const body = (await credential(start.data!)) as Schema['Assertion']
        const { data } = await api.POST('/v1/sessions/passkeys/finish', { params, body })
        return 'challenge' in data! ? data : {}
      }
      case 'register_passkey': {
        const start = await api.POST('/v1/accounts/current/passkeys/registration/begin', {
          params,
          body: proof,
        })
        const body = (await credential(start.data!)) as Schema['Attestation']
        await api.POST('/v1/accounts/current/passkeys/registration/finish', { params, body })
        break
      }
      case 'remove_passkey':
        await api.DELETE('/v1/accounts/current/passkeys/{credentialId}', {
          params: { header, path: { credentialId: id } },
          body: proof,
        })
        break
      case 'provider':
      case 'link_oidc': {
        const login = cmd.action === 'provider'
        const redirect = prepareProvider(config, signal, cmd, login ? 'login' : 'link', account)
        const choice = redirect ? { provider: id, redirect: true } : { provider: id }
        const start = login
          ? await api.POST('/v1/sessions/oidc/start', {
              params,
              body: { ...choice, invited_signup },
            })
          : await api.POST('/v1/accounts/current/oidc/start', {
              params,
              body: { ...choice, ...proof },
            })
        return callback(start.data!, login ? 200 : 204, redirect)
      }
      case 'unlink_oidc':
        await api.POST('/v1/accounts/current/oidc/unlink', {
          params,
          body: { provider: id, subject: cmd.subject!, issuer: cmd.issuer, ...proof },
        })
        break
      case 'deletion': {
        const { response, data } = await api.POST(deletionPath, {
          params,
          body: proof,
        })
        if (
          response.status !== 202 ||
          (withDeletion() && !['accepted', 'confirmation_pending'].includes(data?.status ?? ''))
        )
          throw new AccountError(0)
        return { mailSent: data?.status === 'confirmation_pending' }
      }
    }
    return {}
  }
  return {
    load,
    async withdrawDeletion() {
      await api.DELETE(deletionPath, { params })
    },
    async sessions(cursor?: string) {
      if (config.mobile) throw new AccountError(0, 'unsupported')
      return (await api.GET('/v1/sessions', { params: { query: { cursor } } })).data!
    },
    async logoutOthers() {
      if (config.mobile) throw new AccountError(0, 'unsupported')
      const { response } = await api.POST('/v1/sessions/logout-others', { params })
      if (response.status !== 204) throw new AccountError(0)
    },
    async logoutAll() {
      if (config.mobile) throw new AccountError(0, 'unsupported')
      const { response } = await api.POST('/v1/sessions/logout-all', { params })
      if (response.status !== 204) throw new AccountError(0)
    },
    run,
    verify,
    async current() {
      return (await api.GET('/v1/sessions/current')).data!.id
    },
    saveProfile,
    async preview(body: Schema['InvitationProof']) {
      return (await api.POST('/v1/invitations/preview', { params, body })).data!
    },
    async accept(body: Schema['InvitationProof']) {
      await api.POST('/v1/invitations/accept', { params, body })
    },
    async confirmInvitation(body: Schema['InvitationConfirmationInput']) {
      await api.POST('/v1/invitations/confirmations', { params, body })
    },
    list: (scope?: string) =>
      pages(
        async (cursor) =>
          (
            await api.GET('/v1/invitations', {
              params: { query: { status: 'open', cursor, scope } },
            })
          ).data!,
      ),
    async create(body: Schema['InvitationInput']) {
      return (await api.POST('/v1/invitations', { params, body })).data!
    },
    async revoke(id: string, scope?: string) {
      await api.DELETE('/v1/invitations/{id}', {
        params: { header, path: { id }, query: { scope } },
      })
    },
  }
}
