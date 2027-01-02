// SPDX-License-Identifier: Apache-2.0
import { decodePicture, drawCrop } from '#ui/accounts/picture'
import { displayName } from '#ui/accounts/actions'
import { type Schema, AccountError, type AccountConfig } from '#ui/accounts/client'
const brands = ['Google', 'GitHub', 'Microsoft'].map((name) => ({
  id: name.toLowerCase(),
  display_name: name,
  kind: name.toLowerCase(),
}))
const provider = { id: 'demo', display_name: 'Example ID' }
const signInDraftProviders = [
  { id: 'apple', display_name: 'Apple', kind: 'apple' },
  ...brands.filter((p) => p.kind !== 'github'),
  provider,
]
const issuer = 'https://login.microsoftonline.com/01945000-1234-7001-8000-012345678901/v2.0'
const account = { id: '01945000-1234-7001-8000-012345678901', email: 'reader@example.com' }
const challenge = { challenge: 'a'.repeat(43), expires_at: '2031-01-01T00:00:00Z' }
const empty = (status = 204) => new Response(null, { status })
const json = (value: unknown, status = 200) => Response.json(value, { status })
const problem = (status: number, code: string) =>
  Response.json(
    { status, code, detail: code },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  )
const page = (items: unknown[]) => ({ items, next_cursor: '' })
export function fixture(mode: string, requests: string[]): AccountConfig {
  const alternate = { id: 'alternate', display_name: 'Alternate ID' }
  const mobile = mode.startsWith('mobile')
  const extended = mode.startsWith('sessions')
  const accountExample = mode === 'sessionsAccountExample'
  let sessionReads = 0
  let logoutAttempts = 0
  let othersRevoked = false
  let retryRefresh = false
  const deletion =
    mode.startsWith('sessionsAccount') ||
    mobile ||
    mode.startsWith('delete') ||
    mode === 'legacyMail'
  const bare = /^(delete|mobile)(Recent|Stale)/.test(mode)
  const single = mode.match(/^deleteOnly(.*)/)?.[1]
  let stale = bare && mode.includes('Stale')
  let methodReads = 0

  let pageCount = 0
  let reads = 0
  let offline = true
  const old = mode.startsWith('old') || mode === 'mobileCode'
  const app = mode === 'appAction'
  if (app) document.cookie = 'demo-action-csrf=0; SameSite=Strict; Path=/'
  const redirect = mode === 'redirect' || app
  const server = !app && redirect && document.cookie.includes('demo-server=yes')
  const scenario = redirect ? sessionStorage.getItem('demo-flow') : null
  let failWithdrawal = mode === 'deleteFactor'
  let waiting = scenario === 'waiting'
  let signed =
      old ||
      app ||
      extended ||
      (deletion && mode !== 'mobileLogin') ||
      (!!scenario && scenario !== 'login'),
    totp =
      mode === 'oldCode' ||
      mode === 'oldFactor' ||
      mode === 'mobileCode' ||
      mode === 'deleteFactor' ||
      (server && scenario === 'change_password'),
    passkey =
      app ||
      mode === 'oldPasskey' ||
      mode === 'oldCode' ||
      (deletion && !bare && (!single || single === 'Passkey')) ||
      mode === 'mixed',
    failed = false
  if ((old || deletion || extended) && !mobile)
    document.cookie = 'demo-csrf=0; SameSite=Strict; Path=/'
  const linked =
    app ||
    mode === 'oldCode' ||
    deletion ||
    (redirect && sessionStorage.getItem('demo-linked') === 'yes')
  const subjects = new Set(
    extended
      ? ['sample', 'unsafe', 'missing']
      : mode === 'mixed'
        ? ['sample', 'second']
        : mode === 'deleteFactor'
          ? ['alternate', 'sample']
          : mode === 'deleteRecentUnlinked'
            ? ['alternate']
            : linked && !bare && (!single || single === 'Provider')
              ? ['sample']
              : [],
  )
  let keys: { id: string; name: string; scope: string }[] = []
  let named = accountExample
  if (accountExample) keys.push({ id: 'private-id', name: 'Reports', scope: 'read' })
  let picture: Blob | undefined
  let invitationFailures = 0
  let rejected = false
  const profile: Schema['Profile'] = {
    account_id: account.id,
    email: account.email,
    display_name: null,
    picture_version: null,
    ...(extended && { first_name: 'Ada', last_name: 'Example' }),
  }
  if (mode === 'mobileLogin' || extended) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 2
    picture = new Blob(
      [
        Uint8Array.from(atob(canvas.toDataURL('image/jpeg').split(',')[1]!), (c) =>
          c.charCodeAt(0),
        ),
      ],
      { type: 'image/jpeg' },
    )
    profile.picture_version = crypto.randomUUID()
  }
  function saved() {
    if (!mobile) document.cookie = 'demo-csrf=' + ++csrf + '; SameSite=Strict; Path=/'
    return json(profile)
  }
  let csrf = redirect && !app ? Number(document.cookie.match(/demo-csrf=(\d+)/)?.[1] ?? 0) : 0
  let nextKey = 1
  let failAfterWrite = false
  let failRead = false
  function issued() {
    failRead = failAfterWrite || mode === 'refreshFailure'
    if (mode === 'sessionLoss') signed = false
  }
  const limited = mode === 'restricted'
  function linkProvider() {
    subjects.add('sample')
    sessionStorage.setItem('demo-linked', 'yes')
  }
  function session(status = 200) {
    signed = true
    stale = false
    if (scenario === 'login' && status === 200) linkProvider()
    if (redirect) sessionStorage.setItem('demo-flow', 'signed')
    if (!mobile) document.cookie = 'demo-csrf=' + ++csrf + '; SameSite=Strict; Path=/'
    return json(account, status)
  }
  const invitations: Schema['InvitationMetadata'][] = []
  const scoped = mode.startsWith('manageScope')
  const invitationId = () => account.id.slice(0, -2) + String(++nextKey).padStart(2, '0')
  if (scoped || mode === 'mobileChangingCursor') {
    const common = {
      scope: 'team-7',
      inviter: 'Alex',
      purpose: 'Team 7',
      expires_at: '2035-01-02T10:00:00Z',
      created_at: new Date().toISOString(),
      uses: 0,
      max_uses: 1,
    }
    invitations.push(
      {
        ...common,
        id: invitationId(),
        delivery: 'mail',
        email: 'friend@example.com',
        payload: { role: 'admin' },
      },
      { ...common, id: invitationId(), delivery: 'link', payload: { role: 'member' } },
    )
  }
  const sparse = ['providerOnly', 'passkeyOnly', 'empty'].includes(mode)
  const only = sparse || mode === 'mailOnly'
  const invited = mode.startsWith('invite')
  const policy =
    mode === 'closed' || mode === 'inviteClosed'
      ? 'closed'
      : mode === 'invitationOnly' || mode === 'signInDraft' || (invited && mode !== 'inviteOpen')
        ? 'invitation_only'
        : 'open'
  let accepted = false
  let resume = mode === 'mailResume'
  if (mode.startsWith('manage') || ['inviteSigned', 'inviteMismatch', 'inviteProof'].includes(mode))
    session()
  const controller = new AbortController()
  const mount = 'https://chosen.example/demo/auth/'
  const transport = mobile
    ? {
        mount,
        mobile: {
          signal: controller.signal,
          async signIn() {
            requests.push('Host sign-in')
            signed = true
          },
          async verify() {
            requests.push('Host verification')
            return { challenge: challenge.challenge, expiresAt: challenge.expires_at }
          },
          async signOut() {
            if (mode === 'mobileStaleRetry' && ++logoutAttempts === 1)
              throw new Error('sample-private-value')
            if (!['mobileStaleLate', 'mobileStaleRetry'].includes(mode)) controller.abort()
            signed = false
            if (mode === 'mobileEraseError' || mode === 'mobileStaleError')
              throw new Error('sample-private-value')
            requests.push(mode === 'mobileOffline' ? 'Offline erase' : 'Revoke and erase')
          },
        },
      }
    : { mount: '/demo/auth/', csrfCookie: app ? 'demo-action-csrf' : 'demo-csrf' }
  return {
    ...transport,
    providerReturnPath: '/provider-return',
    authorize: redirect
      ? undefined
      : async (url) => {
          if (mode === 'cancel') throw new DOMException('', 'AbortError')
          if (url.endsWith('/link')) {
            subjects.add('sample')
            return empty()
          }
          if (url.endsWith('/proof')) return json(challenge, 202)
          subjects.add('sample')
          if (mode === 'inviteProviderNew') {
            accepted = true
            return session()
          }
          return json(challenge, 202)
        },
    async credential() {
      if (mode === 'unsupported') throw new AccountError(0, 'unsupported')
      if (mode === 'cancel') throw new DOMException('', 'NotAllowedError')
      return {
        id: 'AQID',
        rawId: 'AQID',
        type: 'public-key',
        response: {
          clientDataJSON: 'e30',
          authenticatorData: 'AQID',
          signature: 'AQID',
          userHandle: 'AQID',
        },
      }
    },
    async fetch(request) {
      if (mobile) {
        if (
          !request.url.startsWith(mount) ||
          request.credentials !== 'omit' ||
          request.redirect !== 'error' ||
          ['cookie', 'authorization', 'origin', 'x-csrf-token'].some((k) => request.headers.has(k))
        )
          throw Error()
        if (mode === 'mobileSlow') {
          requests.push('Refreshing')
          await new Promise((resolve) => setTimeout(resolve, 700))
          if (request.signal.aborted) {
            requests.push('Refresh canceled')
            return json(account)
          }
        }
        if (mode === 'mobileLogin' && signed && offline) {
          offline = false
          requests.push('Host refresh')
          await Promise.resolve()
          request.signal.throwIfAborted()
        }
        request.headers.set('Authorization', 'Bearer fixture')
      }
      const path = new URL(request.url).pathname
      const route = request.method + ' ' + path.slice('/demo/auth/v1/'.length)
      requests.push(route)
      if (
        (mode === 'mobileProfileExpired' && waiting && route === 'GET accounts/current/profile') ||
        (mode === 'mobilePreviewExpired' && route === 'POST invitations/preview')
      )
        return problem(401, 'unauthorized')
      if (mode === 'slow') await new Promise((resolve) => setTimeout(resolve, 700))
      request.signal.throwIfAborted()
      if (mode === 'fail' && !failed) {
        failed = true
        return problem(500, 'other')
      }
      const requestCopy = request.clone()
      const upload = route === 'PUT accounts/current/profile/picture'
      const body = request.body && !upload ? await request.json() : {}
      const protectedAction =
        /^POST accounts\/current\/(password|api-keys|passkeys\/registration\/begin|oidc\/(start|unlink)|totp-enrollments|totp\/(disable|recovery-codes)|deletion)$/.test(
          route,
        ) || route.startsWith('DELETE accounts/current/passkeys/')
      if (
        protectedAction &&
        (old ||
          app ||
          mode === 'fresh' ||
          (server && !route.endsWith('/oidc/start')) ||
          (mode === 'deleteFactor' && route.endsWith('/password')) ||
          (mode === 'mixed' && route.endsWith('/unlink')))
      ) {
        if (!body.current_password && !body.challenge)
          return problem(403, 'fresh_authentication_required')
        if (
          (old || app || mode === 'fresh') &&
          ((body.current_password !== 'demo-password' && body.challenge !== challenge.challenge) ||
            (totp &&
              (!body.challenge || mode === 'oldCode' || mode === 'mobileCode') &&
              body.totp_code !== '123456' &&
              body.recovery_code !== 'abcde-23456'))
        )
          return problem(401, 'unauthorized')
      }
      if (redirect && route.endsWith('/oidc/start')) {
        if (body.redirect !== true) return problem(400, 'invalid')
        const flow = route.startsWith('POST sessions')
          ? 'login'
          : route.includes('current/oidc')
            ? 'link'
            : (body.operation ?? 'deletion')
        sessionStorage.setItem('demo-flow', flow)
        if (server) return fetch(requestCopy)
        // Simulate the external provider on the HTTP development server.
        const navigation = (window as Window & { navigation?: EventTarget }).navigation
        if (!navigation) {
          sessionStorage.removeItem('demo-flow')
          throw new AccountError(0, 'unsupported')
        }
        navigation.addEventListener(
          'navigate',
          (event) => {
            if (
              (event as Event & { destination: { url: string } }).destination.url !==
              'https://provider.invalid/'
            )
              return
            event.preventDefault()
            queueMicrotask(() => location.assign('/provider'))
          },
          { once: true },
        )
        return json({
          authorization_url: 'https://provider.invalid/',
          attempt_id: crypto.randomUUID().replace(/^(.{14})./, '$17'),
        })
      }
      if (redirect && route === 'POST oidc/results') {
        if (!scenario || scenario === 'signed') return problem(410, 'oidc_stale')
        if (sessionStorage.getItem('demo-refused')) {
          sessionStorage.removeItem('demo-refused')
          if (!signed) sessionStorage.removeItem('demo-flow')
          else sessionStorage.setItem('demo-flow', 'signed')
          return problem(403, 'oidc_refused')
        }
        const result = server
          ? await fetch(requestCopy)
          : scenario === 'link'
            ? empty()
            : json(
                {
                  ...challenge,
                  kind: scenario === 'login' || scenario === 'deletion' ? scenario : 'credential',
                  operation: scenario === 'login' || scenario === 'deletion' ? undefined : scenario,
                },
                202,
              )
        failAfterWrite = result.headers.get('Demo-Fail-Read') === 'after-write'
        failed = result.headers.get('Demo-Fail-Read') === 'once'
        if (result.status === 200) session()
        if (scenario === 'link' && result.status === 204) linkProvider()
        if (signed) sessionStorage.setItem('demo-flow', 'signed')
        else sessionStorage.removeItem('demo-flow')
        return result
      }
      const protectedWrite =
        route === 'POST sessions/logout-all' ||
        route === 'POST sessions/logout-others' ||
        route === 'POST invitations' ||
        route === 'POST invitations/accept' ||
        route.startsWith('DELETE invitations/') ||
        (request.method !== 'GET' && /^(accounts|sessions)\/current/.test(route.split(' ')[1]!))
      if (
        !path.startsWith('/demo/auth/v1/') ||
        (mobile
          ? request.headers.get('Authorization') !== 'Bearer fixture'
          : request.credentials !== 'same-origin' ||
            request.headers.get('X-CSRF-Token') !== (protectedWrite ? String(csrf) : null))
      )
        return problem(403, 'forbidden')
      if (protectedWrite && mode === 'expired') {
        signed = false
        return problem(401, 'unauthorized')
      }
      if (protectedWrite && mode === 'missing') return problem(404, 'invalid')
      if (route.includes('accounts/current/profile') && !signed) return problem(401, 'unauthorized')
      if (route.startsWith('GET accounts/' + account.id + '/pictures/')) {
        if (
          !signed ||
          !picture ||
          route !== 'GET accounts/' + account.id + '/pictures/' + profile.picture_version
        )
          return problem(404, 'missing')
        return new Response(picture, {
          headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-cache' },
        })
      }
      if (
        (mode === 'inviteRetry' && route === 'POST invitations/preview') ||
        (mode === 'manageRetry' && route === 'GET invitations')
      ) {
        if (++invitationFailures <= 2) return problem(500, 'internal')
      }
      if (route === 'POST invitations/preview') {
        const status: Schema['InvitationPreview']['status'] =
          accepted && body.token
            ? 'accepted'
            : !body.token && !resume
              ? 'invalid'
              : mode === 'inviteMismatch' && signed
                ? 'mismatch'
                : mode === 'inviteProof' && body.confirmation !== 'c'.repeat(43)
                  ? 'confirmation'
                  : mode === 'inviteInvalid'
                    ? 'invalid'
                    : mode === 'inviteExpired'
                      ? 'expired'
                      : mode === 'inviteRevoked'
                        ? 'revoked'
                        : mode === 'inviteExhausted'
                          ? 'exhausted'
                          : 'open'
        return json({
          status,
          inviter: 'Alex',
          purpose: 'Example team',
        } satisfies Schema['InvitationPreview'])
      }
      if (route === 'POST invitations/confirmations' || route === 'POST invitations')
        requests.push(route + ' locale=' + body.locale)
      if (route === 'POST invitations/confirmations') return empty(202)
      if (route === 'POST invitations/accept') {
        if (
          !signed ||
          (!body.token && !resume) ||
          mode === 'inviteMismatch' ||
          (mode === 'inviteProof' && !body.confirmation)
        )
          return problem(403, 'invitation_mismatch')
        accepted = true
        return empty()
      }
      if (
        route === 'GET invitations' ||
        route === 'POST invitations' ||
        route.startsWith('DELETE invitations/')
      ) {
        const query = new URL(request.url).searchParams
        if (scoped) {
          const scope = route === 'POST invitations' ? body.scope : query.get('scope')
          if (scope !== 'team-7') return problem(403, 'forbidden')
        } else if (query.has('scope') || body.scope !== undefined) return problem(400, 'invalid')
      }
      if (route === 'GET invitations') {
        if (mode === 'mobileChangingCursor' && ++pageCount <= 101)
          return json({ items: invitations, next_cursor: 'sample-private-value-' + pageCount })
        if (mode === 'manageSlow') {
          await new Promise((resolve) => setTimeout(resolve, 800))
          return problem(403, 'forbidden')
        }
        if (mode === 'manageDenied' || (mode === 'manageLoss' && invitations.length))
          return problem(403, 'forbidden')
        if (new URL(request.url).searchParams.get('status') !== 'open')
          return problem(400, 'invalid')
        if (invitations.length && !new URL(request.url).searchParams.has('cursor'))
          return json({ items: [], next_cursor: 'next' } satisfies Schema['InvitationPage'])
        return json(page(invitations))
      }
      if (route === 'POST invitations') {
        const input: Schema['InvitationInput'] = body
        if (
          !input.inviter ||
          !input.purpose ||
          JSON.stringify(input.payload) !==
            JSON.stringify(
              ['Read project', 'Projekt lesen'].includes(input.purpose)
                ? scoped
                  ? { role: 'admin' }
                  : { project: 2 }
                : scoped
                  ? { role: 'member' }
                  : { team: 1 },
            ) ||
          (input.delivery === 'link' && input.email !== undefined) ||
          !Date.parse(input.expires_at) ||
          input.max_uses ||
          (input.delivery === 'mail' && !input.email)
        )
          return problem(400, 'invalid')
        const item: Schema['InvitationMetadata'] = {
          id: invitationId(),
          ...(scoped && { scope: input.scope, email: input.email, payload: input.payload }),
          inviter: input.inviter,
          purpose: input.purpose,
          delivery: input.delivery,
          expires_at: input.expires_at,
          created_at: new Date().toISOString(),
          uses: 0,
          max_uses: 1,
        }
        invitations.push(item)
        return json(
          {
            invitation: item,
            link:
              input.delivery === 'link'
                ? 'https://example.com/invite#' + 'm'.repeat(43)
                : undefined,
          } satisfies Schema['CreatedInvitation'],
          201,
        )
      }
      if (route.startsWith('DELETE invitations/')) {
        const index = invitations.findIndex((item) => route.endsWith(item.id))
        if (index < 0) return problem(404, 'missing')
        invitations.splice(index, 1)
        return empty()
      }
      if (
        ['POST accounts', 'POST sessions/oidc/start', 'POST email-sign-ins'].includes(route) &&
        invited &&
        policy !== 'closed'
      ) {
        if (!body.invited_signup?.token) return problem(400, 'invalid')
        resume = route === 'POST sessions/oidc/start' && mode === 'inviteOpen'
      }
      if (route === 'POST email-sign-ins') return empty(202)
      if (route === 'POST email-sign-ins/confirm') {
        if (
          !body.token ||
          ['mailInvalid', 'mailExpired', 'mailSuperseded', 'mailReused'].includes(mode)
        )
          return problem(400, 'invalid')
        return mode === 'mailFactor' ? json(challenge, 202) : session()
      }
      switch (route) {
        case 'GET accounts/current/profile':
          return json(profile)
        case 'PUT accounts/current/profile': {
          if ((mode === 'profileRetry' || accountExample) && !rejected) {
            rejected = true
            return problem(400, 'invalid')
          }
          const names = ['display_name', 'first_name', 'last_name'] as const
          const supplied = Object.keys(body)
          if (!supplied.length || supplied.some((key) => !names.some((field) => field === key)))
            return problem(400, 'invalid')
          const changes: Partial<Schema['Profile']> = {}
          for (const key of names) {
            if (!(key in body)) continue
            const name = body[key]
            if (name !== null && (typeof name !== 'string' || !displayName(name)))
              return problem(400, 'invalid')
            changes[key] = name === null ? null : displayName(name)!
          }
          if (extended) requests.push('Profile fields ' + supplied.join(', '))
          Object.assign(profile, changes)
          if (mode === 'profileSlow') {
            await new Promise((resolve) => setTimeout(resolve, 900))
            return json(profile)
          }
          return saved()
        }
        case 'PUT accounts/current/profile/picture': {
          const file = await request.blob()
          if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type))
            return problem(415, 'media')
          const image = await decodePicture(new File([file], 'picture', { type: file.type }))
          if (image === 'large') return problem(413, 'large')
          if (image === 'invalidPicture') return problem(400, 'invalid')
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 256
          drawCrop(canvas, image, 50, 50, 100)
          image.close()
          const jpeg = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/jpeg'),
          )
          if (!jpeg) return problem(500, 'other')
          picture = jpeg
          profile.picture_version = crypto.randomUUID()
          return saved()
        }
        case 'DELETE accounts/current/profile/picture':
          picture = undefined
          profile.picture_version = null
          return saved()
        case 'GET sign-in-methods':
          if (server && failed) {
            failed = false
            return problem(500, 'other')
          }
          return json({
            password: !only && mode !== 'mixed',
            signup_mode: limited || mode === 'legacy' ? undefined : policy,
            email_sign_in: mode.startsWith('mail') || invited || policy !== 'open',
            signup: !limited && policy === 'open',
            password_reset: !only && !limited,
            passkey: mode === 'passkeyOnly' || (!only && !limited),
            providers: extended
              ? [...brands, provider]
              : mode === 'providerOnly'
                ? [{ ...provider, display_name: 'Google', kind: 'google' }]
                : mode === 'signInDraft'
                  ? signInDraftProviders
                  : mode === 'branded'
                    ? brands
                    : only || limited || mode === 'mixed'
                      ? []
                      : mode === 'kinds'
                        ? [{ ...provider, display_name: 'Google', kind: 'google' }]
                        : mode === 'deleteFactor'
                          ? [alternate, provider]
                          : [provider],
          })
        case 'GET sessions': {
          if (!extended || !signed) return problem(401, 'unauthorized')
          const revoked = othersRevoked
          const cursor = new URL(request.url).searchParams.get('cursor')
          const delay = mode === 'sessionsAccountRetry' && cursor?.startsWith('b') ? 900 : 250
          await new Promise((resolve) => setTimeout(resolve, delay))
          if (delay === 900) requests.push('Third page returned')
          if (mode === 'sessionsEmpty') return json(page([]))
          if (revoked && cursor) return problem(400, 'invalid')
          if (revoked && retryRefresh) {
            retryRefresh = false
            return problem(500, 'internal')
          }
          const second = 'a'.repeat(64)
          const third = 'b'.repeat(64)
          if (cursor && cursor !== second && cursor !== third) return problem(400, 'invalid')
          if (mode === 'sessionsExpired' && cursor) {
            signed = false
            return problem(401, 'unauthorized')
          }
          if (
            (((mode === 'sessionsRetry' || mode.startsWith('sessionsAccount')) &&
              cursor === second) ||
              (mode === 'sessionsInitialRetry' && !cursor)) &&
            ++sessionReads === 1
          )
            return problem(500, 'internal')
          const day = cursor === third ? '08' : cursor ? '10' : '12'
          return json({
            items: [
              {
                created_at: `2026-12-${day}T08:30:00Z`,
                last_used_at: `2026-12-${day}T12:15:00Z`,
                expires_at: '2027-01-02T08:30:00Z',
                current: !cursor,
              },
            ],
            next_cursor: revoked || cursor === third ? '' : cursor === second ? third : second,
          })
        }
        case 'POST sessions/logout-others':
          if (!extended || !signed) return problem(401, 'unauthorized')
          if (request.body) return problem(400, 'invalid')
          await new Promise((resolve) => setTimeout(resolve, 250))
          if (mode === 'sessionsAccountRetry' && ++logoutAttempts === 1)
            return problem(500, 'internal')
          othersRevoked = true
          retryRefresh = mode === 'sessionsAccountRetry'
          return empty()
        case 'POST sessions/logout-all':
          if (!extended || !signed) return problem(401, 'unauthorized')
          if (request.body) return problem(400, 'invalid')
          await new Promise((resolve) => setTimeout(resolve, 250))
          if (mode === 'sessionsRetry' && ++logoutAttempts === 1) return problem(500, 'internal')
          signed = false
          document.cookie = 'demo-csrf=; Max-Age=0; Path=/'
          return empty()
        case 'GET sessions/current':
          return signed ? json(account) : problem(401, 'unauthorized')
        case 'GET accounts/current/sign-in-methods':
          if (mode === 'mobileRepeatedCursor' && ++pageCount <= 3)
            return json({ identities: { items: [], next_cursor: 'sample-private-value' } })
          if (failRead) {
            failRead = false
            return problem(500, 'other')
          }
          return json({
            password_set:
              mode === 'deleteRecentAppears'
                ? methodReads++ > 0
                : mode !== 'mobileNow' && !bare && (!single || single === 'Password'),
            totp_enabled: totp,
            recovery_codes_remaining: totp ? 2 : 0,
            identities: page(
              Array.from(subjects, (subject) => ({
                provider: subject === 'alternate' ? alternate : provider,
                ...(extended &&
                  subject === 'sample' && { account_url: 'https://example.com/account' }),
                ...(extended &&
                  subject === 'unsafe' && { account_url: 'http://example.com/account' }),
                subject,
                issuer: redirect || subject === 'second' ? issuer : undefined,
                email: account.email,
                removable: true,
                linked_at:
                  accountExample && subject === 'missing'
                    ? '2030-01-01T00:00:00Z'
                    : challenge.expires_at,
              })),
            ),
          })
        case 'POST accounts':
          return body.email && body.password ? session(201) : problem(400, 'invalid')
        case 'POST sessions':
          if (body.password === 'invalid') return problem(401, 'unauthorized')
          return body.email && body.password ? json(challenge, 202) : problem(400, 'invalid')
        case 'POST sessions/complete':
          failed = failAfterWrite
          return body.challenge === challenge.challenge &&
            (body.totp_code === '123456' || body.recovery_code === 'abcde-23456')
            ? session()
            : problem(400, 'invalid')
        case 'DELETE sessions/current':
          if (mode === 'deleteStaleRetry' && ++logoutAttempts === 1) return problem(500, 'internal')
          if (mode === 'deleteStaleEnded') {
            signed = false
            return problem(401, 'unauthorized')
          }
          if (redirect) sessionStorage.removeItem('demo-flow')
          signed = false
          return empty()
        case 'POST accounts/current/password':
          if (
            server &&
            totp &&
            (body.totp_code !== '123456' || body.challenge !== challenge.challenge)
          )
            return problem(400, 'invalid')
          if (!body.new_password) return problem(400, 'invalid')
          if (redirect) sessionStorage.removeItem('demo-flow')
          signed = false
          return empty()
        case 'POST password-resets/confirm':
          if (!body.newPassword || !body.token) return problem(400, 'invalid')
          if (mode !== 'resetOther') signed = false
          return empty()
        case 'POST email-confirmations/confirm':
          return body.token ? empty() : problem(400, 'invalid')
        case 'POST accounts/current/email-confirmation':
          return mode === 'sessionsAccountMailRejected' ? problem(500, 'internal') : empty(202)
        case 'POST password-resets':
          return empty(202)
        case 'POST accounts/current/totp-enrollments':
          return json(
            { provisioning_uri: 'otpauth://totp/Example', expires_at: challenge.expires_at },
            201,
          )
        case 'POST accounts/current/totp-enrollments/confirm':
        case 'POST accounts/current/totp/recovery-codes':
          if (!totp && body.totp_code !== '123456') return problem(400, 'invalid')
          totp = true
          issued()
          return json({ recovery_codes: ['abcde-23456', 'abcde-67890'] })
        case 'POST accounts/current/totp/disable':
          totp = false
          return empty()
        case 'GET accounts/current/api-keys':
          if (keys.length && !new URL(request.url).searchParams.has('cursor'))
            return json({ items: [], next_cursor: 'page2' })
          return json(page(keys))
        case 'POST accounts/current/api-keys': {
          const key = { id: String(nextKey++), name: body.name, scope: body.scope }
          keys.push(key)
          issued()
          return json({ key, secret: 'demo-once' }, 201)
        }
        case 'GET accounts/current/passkeys':
          return json(
            page([
              ...(passkey ? [{ id: 'AQID', created_at: challenge.expires_at }] : []),
              ...(named ? [{ id: 'BAUG', name: 'Laptop', created_at: challenge.expires_at }] : []),
            ]),
          )
        case 'POST accounts/current/passkeys/registration/finish':
          passkey = true
          return json({ id: 'AQID' }, 201)
        case 'POST sessions/passkeys/finish':
          return session()
        case 'DELETE accounts/current/passkeys/BAUG':
          named = false
          return empty()
        case 'DELETE accounts/current/passkeys/AQID':
          passkey = false
          return empty()
        case 'POST accounts/current/oidc/unlink':
          failed = failAfterWrite
          if (body.issuer !== (redirect || body.subject === 'second' ? issuer : undefined))
            return problem(400, 'invalid')
          if (body.provider !== provider.id || !subjects.delete(body.subject))
            return problem(400, 'invalid')
          if (redirect) sessionStorage.removeItem('demo-linked')
          return empty()
        case 'GET accounts/current/deletion':
          if (mode === 'deleteMissing') return problem(404, 'missing')
          return json({
            email_confirmation_required:
              mode !== 'mobileNow' &&
              mode !== 'deleteNow' &&
              (!['deleteChange', 'deleteRecentChange'].includes(mode) || reads++ === 0),
            pending: waiting || (mode === 'deleteRecentPending' && reads++ > 0),
          })
        case 'DELETE accounts/current/deletion':
          if (failWithdrawal) {
            failWithdrawal = false
            return problem(500, 'other')
          }
          if (redirect) sessionStorage.setItem('demo-flow', 'signed')
          waiting = false
          return empty()
        case 'POST account-deletions/preview':
        case 'POST account-deletions/confirm':
          if (body.token === 'c'.repeat(43) && offline) {
            offline = false
            throw new Error('Offline')
          }
          if (!['a', 'b', 'c'].some((key) => key.repeat(43) === body.token))
            return problem(400, 'invalid')
          if (route.endsWith('preview'))
            return json({ email: 'linked@example.com', expires_at: challenge.expires_at })
          if (body.token === 'b'.repeat(43))
            return json({ code: 'deletion_refused', reason: 'last_owner' }, 409)
          return json({ status: 'accepted' }, 202)
        case 'POST accounts/current/deletion':
          requests.push('Deletion proof {' + Object.keys(body).join(', ') + '}')
          if (bare) {
            if (Object.keys(body).length || mode === 'deleteRecentOld')
              return problem(400, 'invalid')
            await new Promise((resolve) => setTimeout(resolve, 400))
            if (stale) return problem(403, 'fresh_authentication_required')
            waiting = true
            return json({ status: 'confirmation_pending' }, 202)
          }
          if (mode === 'mobileError')
            return json({ code: 'deletion_refused', reason: 'sample-private-value' }, 409)
          if (mode === 'deleteRefuse')
            return json({ code: 'deletion_refused', reason: 'last_owner' }, 409)
          if (
            (deletion || redirect) &&
            mode !== 'mobileNow' &&
            mode !== 'deleteNow' &&
            mode !== 'deleteChange'
          ) {
            if (!body.current_password && !body.challenge) return problem(400, 'invalid')
            if (redirect) sessionStorage.setItem('demo-flow', 'waiting')
            waiting = true
            return json({ status: 'confirmation_pending' }, 202)
          }
          if (body.current_password !== 'demo-password' && body.challenge !== challenge.challenge)
            return problem(401, 'unauthorized')
          if (redirect) sessionStorage.removeItem('demo-flow')
          signed = false
          return deletion ? json({ status: 'accepted' }, 202) : empty(202)
      }
      if (route.startsWith('DELETE accounts/current/api-keys/')) {
        keys = keys.filter((k) => k.id !== path.split('/').pop())
        return empty()
      }
      if (route.endsWith('/passkeys/begin') || route.endsWith('/registration/begin'))
        return json({ publicKey: { challenge: 'AQID' } })
      if (route.endsWith('/passkeys/finish')) return json(challenge, 202)
      if (
        route.endsWith('/oidc/start') &&
        (mode === 'branded'
          ? brands
          : mode === 'signInDraft'
            ? signInDraftProviders
            : [provider]
        ).some((p) => p.id === body.provider)
      )
        return json({
          authorization_url:
            'https://example.com/' +
            (route.startsWith('POST sessions')
              ? 'login'
              : route.includes('current/oidc')
                ? 'link'
                : 'proof'),
        })
      return problem(404, 'missing')
    },
  }
}
