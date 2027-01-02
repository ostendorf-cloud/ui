// SPDX-License-Identifier: Apache-2.0
import { getCurrentScope, onScopeDispose, shallowReactive } from 'vue'
import { AccountError, type AccountConfig, type Schema } from './client.ts'
import type { Command, Snapshot } from './actions.ts'
import { operations, type Values, type Result } from './operations.ts'
import { checkedInput, type ProviderResume } from './provider.ts'

type Proof = Schema['CredentialProof']
type Send<T> = (proof: Proof) => Promise<T>
type Choice = { id: string; label: string }
export interface IdentityConfirmationState {
  open: boolean
  choices: Choice[]
  view: 'choices' | 'password' | 'code' | 'reauthenticate'
  totp: boolean
  recovery?: boolean
  pending: boolean
  problem?: unknown
  confirm: (method: string, values?: Values) => Promise<void>
  dismiss: () => void
}
export function identityChoices(s: Snapshot) {
  const methods = s.methods
  if (!methods) return []
  return [
    ...(s.passkeys.length ? [{ id: 'passkey', label: '' }] : []),
    ...s.offered.providers
      .filter((p) => methods.identities.items.some((i) => i.provider?.id === p.id))
      .map((p) => ({ id: 'provider:' + p.id, label: p.display_name })),
    ...(methods.password_set ? [{ id: 'password', label: '' }] : []),
  ]
}
// A missing list of methods must never count as having none.
export function recentDeletion(s: Snapshot) {
  return (
    !!s.methods && !identityChoices(s).length && s.deletion?.email_confirmation_required === true
  )
}
const stale = () => new AccountError(410, 'oidc_stale')
const canceled = () => new AccountError(0, 'canceled')
const used = new WeakSet<ProviderResume>()
function unauthorized(error: unknown) {
  return (
    !!error &&
    typeof error === 'object' &&
    (('status' in error && error.status === 401) ||
      ('code' in error && error.code === 'unauthorized'))
  )
}
type Options<T> = {
  command: Command
  snapshot: () => Promise<Snapshot>
  api: Pick<ReturnType<typeof operations>, 'verify' | 'current'>
  send: Send<T>
  method?: string
  values?: Values
  input?: Record<string, string>
  resume?: ProviderResume
  provider?: (proof: Result) => T
  opening?: () => Promise<void>
  signOut?: () => Promise<T>
}

export function identityFlow() {
  let cancel: (() => void) | undefined
  const state = shallowReactive<IdentityConfirmationState>({
    open: false,
    choices: [],
    view: 'choices',
    totp: false,
    pending: false,
    async confirm() {},
    dismiss() {
      if (!state.pending) cancel?.()
    },
  })
  function run<T>({
    command,
    snapshot,
    api,
    send,
    method = 'recent',
    values,
    input,
    resume,
    provider,
    opening,
    signOut,
  }: Options<T>): Promise<T> {
    if (cancel) return Promise.reject(canceled())
    return new Promise<T>((resolve, reject) => {
      let proof: Result | undefined
      function finish() {
        proof = undefined
        cancel = undefined
        state.open = false
        state.choices = []
        state.view = 'choices'
        state.totp = false
        state.pending = false
        state.problem = undefined
        state.confirm = async () => {}
      }
      function fail(error: unknown) {
        if (cancel !== stop) return
        finish()
        reject(error)
      }
      function success(value: T) {
        if (cancel !== stop) return
        finish()
        resolve(value)
      }
      function stop() {
        fail(canceled())
      }
      cancel = stop
      async function start() {
        let refusal: unknown = new AccountError(403, 'fresh_authentication_required')
        if (resume) {
          if (used.has(resume)) throw stale()
          used.add(resume)
          if (resume.operation !== command.proof || !(Date.parse(resume.expiresAt) > Date.now()))
            throw stale()
        } else if (method === 'recent' && command.proof !== 'deletion') {
          try {
            return success(await send({}))
          } catch (error) {
            if (
              !error ||
              typeof error !== 'object' ||
              !('code' in error) ||
              error.code !== 'fresh_authentication_required'
            )
              throw error
            refusal = error
          }
        }
        if (cancel !== stop) return
        const s = await snapshot().catch((error) => {
          if (resume && unauthorized(error)) throw stale()
          throw error
        })
        if (cancel !== stop) return
        if (
          resume &&
          (resume.account !== s.account?.id || !(Date.parse(resume.expiresAt) > Date.now()))
        )
          throw stale()
        const choices = identityChoices(s)
        if (!resume && !choices.length) {
          if (method !== 'recent' || command.proof !== 'deletion' || !recentDeletion(s))
            throw refusal
          try {
            return success(await send({}))
          } catch (error) {
            if (
              !signOut ||
              !(error instanceof AccountError) ||
              error.status !== 403 ||
              error.code !== 'fresh_authentication_required'
            )
              throw error
          }
          if (cancel !== stop) return
          await opening?.()
          if (cancel !== stop) return
          state.confirm = async (id) => {
            if (id !== 'reauthenticate' || cancel !== stop || state.pending) return
            state.problem = undefined
            state.pending = true
            try {
              success(await signOut())
            } catch (error) {
              if (cancel !== stop) return
              state.problem = error
              state.pending = false
            }
          }
          state.view = 'reauthenticate'
          state.open = true
          return
        }
        await opening?.()
        if (cancel !== stop) return
        state.choices = choices
        state.totp = !!s.methods?.totp_enabled
        state.view = resume ? 'code' : 'choices'
        state.open = !resume || state.totp
        proof = resume
        async function checkSession(error: unknown) {
          const account = await api.current().catch(() => undefined)
          if (!account || account !== s.account?.id) throw error
        }
        state.confirm = async (id, v = {}) => {
          if (cancel !== stop || state.pending) return
          const code = id === 'code' && state.view === 'code' && proof
          if (!code && !state.choices.some((choice) => choice.id === id)) return
          state.problem = undefined
          if (!code) proof = undefined
          const password = id === 'password'
          if (password) {
            state.view = 'password'
            if (!v.currentPassword) return
          }
          const body: Proof = {}
          if (password) body.current_password = v.currentPassword
          if (state.totp && (password || code)) {
            if (v.recovery) body.recovery_code = v.recovery
            else if (v.otp && /^\d{6}$/.test(v.otp)) body.totp_code = v.otp
            else {
              state.problem = new AccountError(0, 'invalid')
              return
            }
          }
          state.pending = true
          try {
            if (!password && !code) {
              state.view = 'choices'
              const via = id.startsWith('provider:')
              try {
                const result = await api.verify(
                  command,
                  s.account?.id,
                  via ? id.slice(9) : undefined,
                  input,
                )
                if (cancel !== stop) return
                if (
                  !result.challenge ||
                  ((via || result.expiresAt !== undefined) &&
                    !(Date.parse(result.expiresAt ?? '') > Date.now()))
                )
                  throw stale()
                if (via && provider) return success(provider(result))
                proof = result
                if (via && state.totp) {
                  state.view = 'code'
                  return
                }
              } catch (error) {
                if (cancel !== stop) return
                if (unauthorized(error)) await checkSession(error)
                if (cancel === stop) state.problem = error
                return
              }
            }
            if (proof) {
              if (proof.expiresAt && Date.parse(proof.expiresAt) <= Date.now()) {
                proof = undefined
                state.view = 'choices'
                state.problem = stale()
                return
              }
              body.challenge = proof.challenge
            }
            try {
              success(await send(body))
            } catch (error) {
              if (cancel !== stop) return
              if (!unauthorized(error)) throw error
              await checkSession(error)
              if (cancel !== stop) return
              if (proof && state.totp) {
                state.view = 'code'
                state.open = true
                if (!code) return
              } else if (proof) {
                // Without a code to add, the same proof would only be rejected again.
                proof = undefined
                if (!state.choices.length) throw error
                state.view = 'choices'
              }
              state.open = true
              state.problem = error
            }
          } catch (error) {
            fail(error)
          } finally {
            if (cancel === stop) state.pending = false
          }
        }
        if (resume && !state.totp) await state.confirm('code')
        else if (method !== 'recent') await state.confirm(method, values)
      }
      void start().catch(fail)
    })
  }
  return { state, run, cancel: () => cancel?.() }
}

export function useIdentityConfirmation(
  config: AccountConfig,
  options: { operation: Schema['CredentialOperation']; resume?: ProviderResume },
) {
  const flow = identityFlow()
  let resume = options.resume
  let active: AbortController | undefined
  function cancel() {
    resume = undefined
    active?.abort()
    flow.cancel()
  }
  function hide(event: PageTransitionEvent) {
    if (event.persisted) cancel()
  }
  const signal = config.mobile?.signal
  if (getCurrentScope()) {
    if (typeof window !== 'undefined') window.addEventListener('pagehide', hide)
    onScopeDispose(() => {
      if (typeof window !== 'undefined') window.removeEventListener('pagehide', hide)
      cancel()
    })
  }
  async function run<T>(send: Send<T>, settings: { input?: Record<string, string> } = {}) {
    if (active || signal?.aborted) throw canceled()
    const input = checkedInput(
      settings.input === undefined ? (resume?.input ?? {}) : settings.input,
    )
    const controller = new AbortController()
    const api = operations(config, controller.signal)
    active = controller
    signal?.addEventListener('abort', cancel)
    try {
      const pending = flow.run({
        command: { action: options.operation, proof: options.operation },
        api,
        send,
        input,
        resume,
        snapshot: () =>
          api.load({ apiKeys: false, deletion: false, totpSetup: false, confirmationMail: false }),
      })
      resume = undefined
      return await pending
    } finally {
      signal?.removeEventListener('abort', cancel)
      active = undefined
    }
  }
  return { state: flow.state, run }
}
