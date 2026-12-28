// SPDX-License-Identifier: Apache-2.0
import { decodePicture, drawCrop } from '#ui/accounts/picture'
import { displayName } from '#ui/accounts/actions'
import { AccountError, type AccountConfig } from '#ui/accounts/client'
const provider = { id: 'demo', display_name: 'Example ID' }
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
  let signed = false,
    totp = false,
    passkey = mode === 'mixed',
    failed = false
  const subjects = new Set(mode === 'mixed' ? ['sample', 'second'] : [])
  let keys: { id: string; name: string; scope: string }[] = []
  let picture: Blob | undefined
  let rejected = false
  const profile = {
    account_id: account.id,
    email: account.email,
    display_name: null as string | null,
    picture_version: null as string | null,
  }
  function saved() {
    document.cookie = 'demo-csrf=' + ++csrf + '; SameSite=Strict; Path=/'
    return json(profile)
  }
  let csrf = 0
  let nextKey = 1
  let failRead = false
  function issued() {
    failRead = mode === 'refreshFailure'
    if (mode === 'sessionLoss') signed = false
  }
  const limited = mode === 'restricted'
  function session(status = 200) {
    signed = true
    document.cookie = 'demo-csrf=' + ++csrf + '; SameSite=Strict; Path=/'
    return json(account, status)
  }
  return {
    mount: '/demo/auth/',
    csrfCookie: 'demo-csrf',
    async authorize(url) {
      if (mode === 'cancel') throw new DOMException('', 'AbortError')
      if (url.endsWith('/link')) {
        subjects.add('sample')
        return empty()
      }
      if (url.endsWith('/proof')) return json(challenge, 202)
      subjects.add('sample')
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
      const path = new URL(request.url).pathname
      const route = request.method + ' ' + path.slice('/demo/auth/v1/'.length)
      requests.push(route)
      if (mode === 'slow') await new Promise((resolve) => setTimeout(resolve, 700))
      request.signal.throwIfAborted()
      if (mode === 'fail' && !failed) {
        failed = true
        return problem(500, 'other')
      }
      const upload = route === 'PUT accounts/current/profile/picture'
      const body = request.body && !upload ? await request.json() : {}
      const protectedWrite =
        request.method !== 'GET' && /^(accounts|sessions)\/current/.test(route.split(' ')[1]!)
      if (
        !path.startsWith('/demo/auth/v1/') ||
        request.credentials !== 'same-origin' ||
        request.headers.get('X-CSRF-Token') !== (protectedWrite ? String(csrf) : null)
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
      switch (route) {
        case 'GET accounts/current/profile':
          return json(profile)
        case 'PUT accounts/current/profile': {
          if (mode === 'profileRetry' && !rejected) {
            rejected = true
            return problem(400, 'invalid')
          }
          const name = body.display_name
          if (name !== null && (typeof name !== 'string' || !displayName(name)))
            return problem(400, 'invalid')
          profile.display_name = name === null ? null : displayName(name)!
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
          return json({
            password: mode !== 'mixed',
            signup: !limited,
            password_reset: !limited,
            passkey: !limited,
            providers: limited || mode === 'mixed' ? [] : [provider],
          })
        case 'GET sessions/current':
          return signed ? json(account) : problem(401, 'unauthorized')
        case 'GET accounts/current/sign-in-methods':
          if (failRead) {
            failRead = false
            return problem(500, 'other')
          }
          return json({
            password_set: true,
            totp_enabled: totp,
            recovery_codes_remaining: totp ? 2 : 0,
            identities: page(
              Array.from(subjects, (subject) => ({
                provider,
                subject,
                email: account.email,
                removable: true,
                linked_at: challenge.expires_at,
              })),
            ),
          })
        case 'POST accounts':
          return body.email && body.password ? session(201) : problem(400, 'invalid')
        case 'POST sessions':
          return body.email && body.password ? json(challenge, 202) : problem(400, 'invalid')
        case 'POST sessions/complete':
          return body.challenge === challenge.challenge &&
            (body.totp_code === '123456' || body.recovery_code === 'abcde-23456')
            ? session()
            : problem(400, 'invalid')
        case 'DELETE sessions/current':
          signed = false
          return empty()
        case 'POST accounts/current/password':
          if (!body.new_password) return problem(400, 'invalid')
          signed = false
          return empty()
        case 'POST password-resets/confirm':
          if (!body.newPassword || !body.token) return problem(400, 'invalid')
          if (mode !== 'resetOther') signed = false
          return empty()
        case 'POST email-confirmations/confirm':
          return body.token ? empty() : problem(400, 'invalid')
        case 'POST accounts/current/email-confirmation':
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
          if (mode === 'fresh' && !body.current_password && !body.challenge)
            return problem(403, 'fresh_authentication_required')
          const key = { id: String(nextKey++), name: body.name, scope: body.scope }
          keys.push(key)
          issued()
          return json({ key, secret: 'demo-once' }, 201)
        }
        case 'GET accounts/current/passkeys':
          return json(page(passkey ? [{ id: 'AQID', created_at: challenge.expires_at }] : []))
        case 'POST accounts/current/passkeys/registration/finish':
          passkey = true
          return json({ id: 'AQID' }, 201)
        case 'POST sessions/passkeys/finish':
          return session()
        case 'DELETE accounts/current/passkeys/AQID':
          passkey = false
          return empty()
        case 'POST accounts/current/oidc/unlink':
          if (body.provider !== provider.id || !subjects.delete(body.subject))
            return problem(400, 'invalid')
          return empty()
        case 'POST accounts/current/deletion':
          if (body.current_password !== 'demo-password' && body.challenge !== challenge.challenge)
            return problem(401, 'unauthorized')
          signed = false
          return empty(202)
      }
      if (route.startsWith('DELETE accounts/current/api-keys/')) {
        keys = keys.filter((k) => k.id !== path.split('/').pop())
        return empty()
      }
      if (route.endsWith('/passkeys/begin') || route.endsWith('/registration/begin'))
        return json({ publicKey: { challenge: 'AQID' } })
      if (route.endsWith('/passkeys/finish')) return json(challenge, 202)
      if (route.endsWith('/oidc/start') && body.provider === provider.id)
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
