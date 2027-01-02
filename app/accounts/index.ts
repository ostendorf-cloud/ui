// SPDX-License-Identifier: Apache-2.0
import { identityFlow, recentDeletion } from './confirmation'
import { useInvitation, validProof } from './invitation'
import { useSessionPages } from './management'
import type { ProviderReturn } from './provider'
import type { Router } from 'vue-router'
import {
  nextTick,
  toRaw,
  computed,
  ref,
  shallowRef,
  onMounted,
  onUnmounted,
  watch,
  reactive,
} from 'vue'
import {
  commands,
  problemText,
  fields,
  type AccountActions,
  type AccountLabels,
  type Command,
  type Snapshot,
  type ProfileSaveInput,
} from './actions'
import { hostCall, AccountError, type AccountConfig, type Schema } from './client'
import { hostAction, operations, type Result, type Values } from './operations'
export { useIdentityConfirmation, type IdentityConfirmationState } from './confirmation'
export { accountConfirmationLabels, type AccountConfirmationLabels } from './confirmation-labels'
export type { ProviderResume } from './provider'
export { accountDeletionLabels, type AccountDeletionLabels } from './deletion'
export {
  matchesProviderReturnPath,
  providerAccountUrl,
  takeProviderReturn,
  type ProviderReturn,
} from './provider'

export type { AccountConfig, MobileConfig, Schema } from './client'
export { accountClient, accountHeader } from './client'
export type {
  AccountActions,
  AccountLabels,
  Command,
  ProfileAccount,
  ProfileLabels,
  ProfileChange,
  ProfileSaveInput,
  SessionLabels,
} from './actions'

export type MailLink = {
  action: 'confirmEmail' | 'reset' | 'mailLogin' | 'invitation' | 'confirmation' | 'deletion'
  token: string
}

export async function takeMailLink(
  router: Router,
  action: MailLink['action'],
): Promise<MailLink | undefined> {
  try {
    await router.isReady()
    const { path, query, hash } = router.currentRoute.value
    if (!hash) return
    const token = hash.slice(1)
    const failure = await router.replace({ path, query, hash: '' })
    if (failure || location.hash) return
    if (action === 'invitation' && token.startsWith('confirmation=')) {
      const proof = token.slice(13)
      return validProof(proof) ? { action: 'confirmation', token: proof } : undefined
    }
    if (
      ['mailLogin', 'invitation', 'confirmation', 'deletion'].includes(action) &&
      !validProof(token)
    )
      return
    return { action, token }
  } catch {
    return
  }
}

export function useAccounts(
  config: AccountConfig,
  labels: () => AccountLabels,
  actions: () => AccountActions = () => ({}),
  link?: MailLink,
  providerReturn?: ProviderReturn,
  locale: () => string = () => 'en-US',
) {
  let api: ReturnType<typeof operations>
  let generation = 0
  let controller: AbortController | undefined
  let challenge = ''
  let incoming = config.mobile ? undefined : providerReturn
  let finish: (() => Promise<void>) | undefined
  // Retry only the account read, never the challenge or the verified write.
  let completed: { account?: string; linkedProvider?: string } | undefined
  let rejectedChallenge: { account?: string } | undefined
  const returning = ref(!!incoming)
  const loginReturn = ref(!!incoming)
  const verified = ref(false)
  let expires = 0
  async function leave() {
    completed = undefined
    const navigate = finish
    finish = undefined
    const version = generation
    if (navigate) {
      pending.value = true
      try {
        await navigate()
      } catch {
        if (version !== generation) return
        finish = navigate
        problem.value = new AccountError(0)
        notice.value = undefined
        return
      } finally {
        if (version === generation) pending.value = false
      }
    }
    if (version === generation) {
      returning.value = false
      loginReturn.value = false
    }
  }
  const invitation = useInvitation(
    link,
    () => !!labels().invitations && !!labels().access,
    !!config.mobile,
  )
  const invalidLogin = link?.action === 'mailLogin' && !validProof(link.token)
  const mail = shallowRef(
    link?.action === 'invitation' || link?.action === 'deletion' || invalidLogin ? undefined : link,
  )
  const accessNotice = ref<'inbox' | 'invalidMail'>()
  const combined = computed(
    () => invitation.active.value && snapshot.value?.offered.signup_mode !== 'closed',
  )
  async function invitationAction(action: 'accept' | 'request' | 'apply' | 'retry', proof = '') {
    const s = snapshot.value
    if (!s || pending.value || selected.value || returning.value) return
    const version = generation
    const current = () => version === generation
    clear()
    pending.value = true
    try {
      const input = invitation.proof()
      if (action === 'request' && input && invitation.canConfirm.value) {
        await api.confirmInvitation({
          token: input.token,
          locale: locale().startsWith('de') ? 'de' : 'en',
        })
        if (current()) accessNotice.value = 'inbox'
      } else if (action === 'accept' && s.account && invitation.preview.value?.status === 'open') {
        await api.accept(input ?? {})
        if (!current()) return
        invitation.show({ status: 'accepted' })
        try {
          const next = await api.load(actions())
          if (current()) snapshot.value = next
        } catch (error) {
          if (current()) snapshot.value = undefined
          throw error
        }
      } else if (action === 'retry' || (action === 'apply' && input && validProof(proof))) {
        await invitation.read(api, !!s.account, current, proof || undefined)
      } else notice.value = 'invalidInput'
    } catch (error) {
      if (!current()) return
      if (error instanceof AccountError && error.status === 401) {
        if (config.mobile) {
          invalidate()
          problem.value = error
          return
        }
        await reload()
        return
      }
      if (!snapshot.value || !invitation.refusal(error)) problem.value = error
    } finally {
      if (current()) pending.value = false
    }
  }
  const snapshot = shallowRef<Snapshot>()
  const identity = identityFlow()
  const pending = ref(false)
  const selected = shallowRef<Command>()
  const result = shallowRef<Result>({})
  const problem = shallowRef<unknown>()
  const deletionNotice = ref<'changed' | 'withdrawn' | 'withdrawFailed'>()
  const notice = ref<'success' | 'accepted' | 'invalidInput' | 'logoutAll'>()
  const fresh = ref(false)
  const hasAccessLabels = computed(() => !!labels().access)
  const hasDeletionLabels = computed(() => !!labels().accountDeletion)
  const choices = computed(() =>
    snapshot.value
      ? commands(
          snapshot.value,
          actions(),
          mail.value?.action,
          hasAccessLabels.value,
          combined.value,
          hasDeletionLabels.value,
        )
      : [],
  )
  const verification = computed(() => {
    const s = snapshot.value
    if (!s?.methods) return []
    const providers = s.offered.providers.filter((p) =>
      s.methods!.identities.items.some((i) => i.provider?.id === p.id),
    )
    return [
      ...(fresh.value || (selected.value?.action === 'deletion' && !recentDeletion(s))
        ? []
        : [{ id: 'recent', label: labels().recent }]),
      ...(s.methods.password_set ? [{ id: 'password', label: labels().currentPassword }] : []),
      ...(s.passkeys.length ? [{ id: 'passkey', label: labels().passkey }] : []),
      ...providers.map((p) => ({ id: 'provider:' + p.id, label: p.display_name })),
    ]
  })
  const sessions = config.mobile
    ? undefined
    : useSessionPages(
        () => snapshot.value?.account?.id,
        (cursor) => api.sessions(cursor),
        reload,
      )
  const logoutAllCount = ref(0)
  const logoutOthersFailed = ref(false)
  const canEndSessions = computed(
    () =>
      !!sessions &&
      !!snapshot.value?.account &&
      !pending.value &&
      !returning.value &&
      !selected.value &&
      !result.value.secret &&
      !result.value.codes,
  )
  async function logoutOthers() {
    const account = snapshot.value?.account
    if (!sessions || !account || !canEndSessions.value) return false
    const version = generation
    logoutOthersFailed.value = false
    pending.value = true
    try {
      await api.logoutOthers()
      if (version !== generation || snapshot.value?.account?.id !== account.id) return false
      await sessions.refresh()
      return true
    } catch (error) {
      if (version !== generation) return false
      if (error instanceof AccountError && error.status === 401)
        await refreshSession(account.id, version)
      if (version === generation && snapshot.value?.account?.id === account.id)
        logoutOthersFailed.value = true
      return false
    } finally {
      if (version === generation) pending.value = false
    }
  }
  async function logoutAll() {
    const s = snapshot.value
    if (!s?.account || !canEndSessions.value) return false
    const version = generation
    clear()
    pending.value = true
    try {
      await api.logoutAll()
      if (version !== generation || snapshot.value?.account?.id !== s.account.id) return false
      invitation.forget()
      mail.value = undefined
      snapshot.value = { offered: s.offered, keys: [], passkeys: [] }
      notice.value = 'logoutAll'
      logoutAllCount.value++
      return true
    } catch (error) {
      if (version === generation && error instanceof AccountError && error.status === 401)
        await refreshSession(s.account.id, version)
      return false
    } finally {
      if (version === generation) pending.value = false
    }
  }
  const profileIssue = ref<'invalidName' | 'invalidPicture' | 'large'>()
  const message = computed(() => {
    const l = labels()
    if (pending.value) return l.pending
    if (deletionNotice.value && deletionNotice.value !== 'withdrawFailed' && l.accountDeletion)
      return l.accountDeletion[deletionNotice.value]
    if (accessNotice.value && l.access) return l.access[accessNotice.value]
    if (profileIssue.value && l.editor) return l.editor[profileIssue.value]
    const e = problem.value
    if (e) return problemText(l, e)
    if (notice.value === 'logoutAll') return l.sessions?.loggedOut ?? l.success
    return notice.value ? l[notice.value] : ''
  })
  const closed = ref(false)
  function invalidate() {
    generation++
    controller?.abort()
    clear()
    pending.value = false
    invitation.forget()
    mail.value = undefined
    snapshot.value = undefined
  }
  function closeSession() {
    if (closed.value) return
    closed.value = true
    invalidate()
  }
  async function signOut(accepted = false) {
    if (!config.mobile || closed.value) return
    closeSession()
    const version = generation
    try {
      await hostCall(config.mobile.signOut)
      if (version === generation) notice.value = accepted ? 'accepted' : 'success'
    } catch (error) {
      if (version === generation) problem.value = error
    }
  }
  async function refreshSession(accountId: string, version: number) {
    if (config.mobile) {
      invalidate()
      problem.value = new AccountError(401, 'unauthorized')
      return
    }
    try {
      const next = await api.load(actions())
      if (version !== generation) return
      if (next.account?.id !== accountId) {
        clear()
        invitation.forget()
        snapshot.value = next
      }
    } catch {
      if (version !== generation) return
      clear()
      snapshot.value = undefined
    }
  }
  async function saveProfile(change: ProfileSaveInput) {
    const s = snapshot.value
    if (
      !labels().editor ||
      returning.value ||
      !s?.account ||
      pending.value ||
      selected.value ||
      result.value.secret ||
      result.value.codes
    )
      return false
    const version = generation
    clear()
    pending.value = true
    try {
      const account = await api.saveProfile(change)
      if (version !== generation) return false
      if (account.id !== s.account.id) {
        await reload()
        return false
      }
      snapshot.value = { ...s, account }
      notice.value = 'success'
      return true
    } catch (error) {
      if (version !== generation) return false
      if (error instanceof AccountError) {
        if (error.status === 401) {
          await refreshSession(s.account.id, version)
          if (version !== generation) return false
        }
        if (error.code === 'invalid' || error.code === 'media')
          profileIssue.value = 'picture' in change ? 'invalidPicture' : 'invalidName'
        if (error.code === 'large') profileIssue.value = 'large'
      }
      problem.value = error
      return false
    } finally {
      if (version === generation) pending.value = false
    }
  }
  function clear() {
    identity.cancel()
    resetForm()
  }
  function resetForm() {
    logoutOthersFailed.value = false
    accessNotice.value = undefined
    profileIssue.value = undefined
    selected.value = undefined
    result.value = {}
    verified.value = false
    expires = 0
    challenge = ''
    fresh.value = false
    deletionNotice.value = undefined
    notice.value = undefined
    problem.value = undefined
  }
  async function reload() {
    if (closed.value || config.mobile?.signal?.aborted) return
    const version = ++generation
    const handoff = incoming
    incoming = undefined
    clear()
    snapshot.value = undefined
    pending.value = true
    try {
      controller?.abort()
      controller = new AbortController()
      const resumed = handoff?.consume(config)
      if (resumed) {
        loginReturn.value = !resumed.intent || resumed.intent.flow === 'login'
        finish = resumed.finish
        returning.value = true
      }
      const intent = resumed?.intent
      if (intent && !resumed.challenge) {
        completed = {
          account: intent.account,
          linkedProvider: intent.flow === 'link' ? intent.target : undefined,
        }
      }
      api = operations(
        intent ? { ...config, returnTo: intent.destination } : config,
        controller.signal,
        !!labels().editor,
        () => hasDeletionLabels.value,
      )
      const next = await api.load(actions(), true)
      if (version !== generation) return
      const done = completed
      if (resumed?.error) throw resumed.error
      if (done) {
        if (!done.account || next.account?.id !== done.account)
          throw new AccountError(410, 'oidc_stale')
        if (
          done.linkedProvider &&
          !next.methods?.identities.items.some((i) => i.provider?.id === done.linkedProvider)
        )
          throw new AccountError(0)
      }
      const expected = rejectedChallenge ?? (resumed?.challenge ? intent : undefined)
      if (expected && next.account?.id !== expected.account) {
        finish = undefined
        rejectedChallenge = { account: expected.account }
        throw new AccountError(410, 'oidc_stale')
      }
      if (rejectedChallenge) {
        rejectedChallenge = undefined
        returning.value = false
        loginReturn.value = false
      }
      snapshot.value = next
      if (!resumed?.challenge) {
        await invitation.read(api, !!next.account, () => version === generation)
        if (version !== generation) return
      }
      if (invalidLogin) accessNotice.value = 'invalidMail'
      if (done) {
        if (!loginReturn.value) notice.value = 'success'
        await leave()
        return
      }
      if (!returning.value) return
      const pendingChallenge = resumed?.challenge
      if (!intent || !pendingChallenge) throw new AccountError(410, 'oidc_stale')
      expires = Date.parse(pendingChallenge.expires_at)
      if (expires <= Date.now()) throw new AccountError(410, 'oidc_stale')
      if (intent.flow === 'login') selected.value = { action: 'complete' }
      else {
        const matches = choices.value.filter(
          (c) =>
            c.proof &&
            c.proof === intent.action &&
            c.target === intent.target &&
            c.subject === intent.subject &&
            c.issuer === intent.issuer,
        )
        if (matches.length !== 1) throw new AccountError(410, 'oidc_stale')
        selected.value = matches[0]
        verified.value = true
      }
      challenge = pendingChallenge.challenge
    } catch (error) {
      if (version !== generation) return
      if (config.mobile && error instanceof AccountError && error.status === 401) invalidate()
      problem.value = error
    } finally {
      if (version === generation) pending.value = false
    }
  }
  async function startSignIn(cmd: Command) {
    const version = generation
    pending.value = true
    try {
      await api.run(cmd, {}, {}, '')
      if (generation === version) await reload()
    } catch (error) {
      if (version === generation) problem.value = error
    } finally {
      if (version === generation) pending.value = false
    }
  }
  function login(values: Values) {
    const cmd = choices.value.find((c) => c.action === 'login')
    if (!cmd || config.mobile || selected.value) return
    choose(cmd)
    if (selected.value === cmd) {
      void submit(values)
      if (!pending.value) selected.value = undefined
    }
  }
  function choose(cmd: Command) {
    if (
      identity.state.open ||
      identity.state.pending ||
      pending.value ||
      returning.value ||
      selected.value ||
      result.value.secret ||
      result.value.codes ||
      !choices.value.includes(toRaw(cmd))
    )
      return
    clear()
    if (config.mobile) {
      if (cmd.action === 'logout') {
        void signOut()
        return
      }
      if (hostAction(cmd)) {
        void startSignIn(cmd)
        return
      }
    }
    selected.value = toRaw(cmd)
    if (['logout', 'mailLogin', 'provider', 'passkey', 'link_oidc'].includes(cmd.action))
      void submit({})
  }
  function dismiss() {
    if (result.value.secret || result.value.codes) {
      result.value = {}
      void leave()
      return
    }
    if (identity.state.open || identity.state.pending || pending.value) return
    if (selected.value && selected.value.action === mail.value?.action) mail.value = undefined
    clear()
    void leave()
  }
  async function sendConfirmationMail() {
    const command = choices.value.find((choice) => choice.action === 'sendMail')
    if (!command || selected.value) return
    choose(command)
    if (selected.value !== command) return
    const version = generation
    await submit({})
    if (version === generation && selected.value === command && !pending.value)
      selected.value = undefined
  }
  async function retryReturn() {
    if (pending.value || !returning.value) return
    if (completed || rejectedChallenge) return reload()
    clear()
    await leave()
    if (!returning.value && !snapshot.value) await reload()
  }
  async function withdrawDeletion() {
    const s = snapshot.value
    if (
      identity.state.open ||
      identity.state.pending ||
      pending.value ||
      !s?.account ||
      !s.deletion?.pending ||
      !labels().accountDeletion ||
      actions().deletion === false
    )
      return
    const version = generation
    clear()
    pending.value = true
    try {
      await api.withdrawDeletion()
      if (version !== generation) return
      snapshot.value = { ...s, deletion: { ...s.deletion, pending: false } }
      deletionNotice.value = 'withdrawn'
    } catch (error) {
      if (version !== generation) return
      if (error instanceof AccountError && error.status === 401)
        await refreshSession(s.account.id, version)
      if (version === generation) {
        if (snapshot.value?.account?.id === s.account.id) deletionNotice.value = 'withdrawFailed'
        problem.value = error
      }
    } finally {
      if (version === generation) pending.value = false
    }
  }
  async function submit(v: Values, method = 'recent') {
    const cmd = selected.value
    const s = snapshot.value
    if (!cmd || identity.state.open || identity.state.pending || pending.value || !s) return
    if (
      cmd.action === 'complete'
        ? !challenge
        : cmd.action === 'confirmTotp'
          ? !result.value.setup
          : !choices.value.includes(toRaw(cmd))
    )
      return
    const version = generation
    const proof: Schema['CredentialProof'] = {}
    if (verified.value) method = 'verified'
    const toProvider = cmd.proof && method.startsWith('provider:')
    const factor = cmd.action === 'complete' || (verified.value && s.methods?.totp_enabled)
    problem.value = undefined
    deletionNotice.value = undefined
    notice.value = 'invalidInput'
    const passwordLength = v.newPassword && Array.from(v.newPassword).length
    if (
      (!toProvider && fields(cmd.action).some((key) => !v[key])) ||
      (passwordLength && (passwordLength < 10 || passwordLength > 200)) ||
      (v.otp && !/^\d{6}$/.test(v.otp)) ||
      (v.email && !/^[^\s@]+@[^\s@]+$/.test(v.email))
    )
      return
    if (
      cmd.proof &&
      !verified.value &&
      method !== 'recent' &&
      !verification.value.some((choice) => choice.id === method)
    )
      return
    if (factor) {
      if (v.otp) proof.totp_code = v.otp
      else if (v.recovery) proof.recovery_code = v.recovery
      else return
    }
    deletionNotice.value = undefined
    notice.value = undefined
    pending.value = true
    let signedOut = false
    try {
      if (expires && expires <= Date.now()) {
        clear()
        throw new AccountError(410, 'oidc_stale')
      }
      const invited =
        invitation.active.value && ['provider', 'mailRequest', 'signup'].includes(cmd.action)
          ? invitation.proof()
          : undefined
      const send = async (proof: Schema['CredentialProof']) => {
        // A passkey ceremony or a provider round trip may have outlived the displayed warning.
        if (verified.value || (cmd.action === 'deletion' && labels().accountDeletion)) {
          const current = await api.load(actions())
          if (version !== generation || selected.value !== cmd) return
          if (current.account?.id !== s.account?.id) {
            resetForm()
            snapshot.value = current
            throw new AccountError(401)
          }
          if (
            cmd.action === 'deletion' &&
            labels().accountDeletion &&
            (!current.deletion ||
              current.deletion.pending ||
              current.deletion.email_confirmation_required !==
                s.deletion?.email_confirmation_required ||
              (!verified.value && !Object.keys(proof).length && !recentDeletion(current)))
          ) {
            snapshot.value = current
            selected.value = choices.value.find((c) => c.action === 'deletion')
            if (!selected.value) resetForm()
            deletionNotice.value = 'changed'
            return
          }
          const matches = commands(current, actions()).filter(
            (c) =>
              c.proof === cmd.proof &&
              c.target === cmd.target &&
              c.subject === cmd.subject &&
              c.issuer === cmd.issuer,
          )
          if (
            (verified.value && expires <= Date.now()) ||
            matches.length !== 1 ||
            current.methods?.totp_enabled !== s.methods?.totp_enabled
          ) {
            resetForm()
            throw new AccountError(410, 'oidc_stale')
          }
          if (verified.value) {
            proof.challenge = challenge
            challenge = ''
            expires = 0
            verified.value = false
          }
        }
        return api.run(
          cmd,
          v,
          proof,
          cmd.action === 'complete' ? challenge : (mail.value?.token ?? ''),
          s.account?.id,
          invited,
        )
      }
      const response =
        cmd.proof && !verified.value
          ? await identity.run<Awaited<ReturnType<typeof send>>>({
              command: cmd,
              api,
              send,
              method,
              values: v,
              snapshot: async () => s,
              async opening() {
                fresh.value = true
                pending.value = false
                // One tick mounts the outer dialog. Two more pass before reka-ui hides the page
                // behind it, which would otherwise include the confirmation dialog.
                for (let tick = 0; tick < 3; tick++) await nextTick()
              },
              async signOut() {
                try {
                  await api.run({ action: 'logout' }, {}, {}, '')
                } catch (error) {
                  // The host can end the session, and with it this dialog, before its cleanup fails.
                  if (version !== generation && closed.value) problem.value = error
                  if (!(error instanceof AccountError && error.status === 401)) throw error
                }
                signedOut = true
                return {}
              },
              provider(result) {
                challenge = result.challenge!
                expires = Date.parse(result.expiresAt!)
                verified.value = true
                return undefined
              },
            })
          : await send(proof)
      if (version !== generation || !response) return
      pending.value = true
      clear()
      if (cmd.action === 'mailLogin') mail.value = undefined
      if (cmd.action === 'mailRequest') {
        accessNotice.value = 'inbox'
        return
      }
      if (response.challenge) {
        challenge = response.challenge
        selected.value = { action: 'complete' }
        return
      }
      if (response.setup) {
        result.value = response
        selected.value = { action: 'confirmTotp' }
        return
      }
      const endsSession =
        !response.mailSent && ['logout', 'deletion', 'change_password'].includes(cmd.action)
      if (cmd.action === mail.value?.action || endsSession) mail.value = undefined
      if (endsSession) {
        if (config.mobile) {
          if (signedOut) closeSession()
          else await signOut(cmd.action === 'deletion')
          return
        }
        snapshot.value = { offered: s.offered, keys: [], passkeys: [] }
        await invitation.read(api, false, () => version === generation)
      } else {
        if (response.secret || response.codes) result.value = response
        if (returning.value)
          completed = { account: cmd.action === 'complete' ? response.accountId : s.account?.id }
        const next = await api.load(actions(), false, (account) => {
          if (version === generation && account.id !== s.account?.id) result.value = {}
        })
        if (version !== generation) return
        if (completed && (!completed.account || completed.account !== next.account?.id))
          throw new AccountError(410, 'oidc_stale')
        completed = undefined
        snapshot.value = next
        if (!next.account) result.value = {}
        if (s.account && next.account?.id !== s.account.id) {
          invitation.forget()
          mail.value = undefined
        }
        if (!s.account && next.account) {
          if (cmd.action === 'signup' && invited) invitation.show({ status: 'accepted' })
          else await invitation.read(api, true, () => version === generation)
        }
      }
      if (version !== generation) return
      if (
        !signedOut &&
        !loginReturn.value &&
        !['login', 'provider', 'passkey', 'complete', 'mailLogin'].includes(cmd.action)
      )
        notice.value = cmd.action === 'deletion' && !response.mailSent ? 'accepted' : 'success'
      if (!response.secret && !response.codes) await leave()
    } catch (error) {
      if (version !== generation) return
      if (config.mobile && error instanceof AccountError && error.status === 401) {
        if (
          method === 'verified' &&
          s.account &&
          (await api.current().catch(() => undefined)) === s.account.id
        ) {
          if (version === generation) problem.value = error
          return
        }
        if (version !== generation) return
        invalidate()
        problem.value = error
        return
      }
      if (cmd.action === 'mailLogin' && selected.value) {
        selected.value = undefined
        if (error instanceof AccountError && [400, 404, 410].includes(error.status)) {
          mail.value = undefined
          accessNotice.value = 'invalidMail'
          return
        }
        problem.value = error
        return
      }
      if (
        invitation.active.value &&
        error instanceof AccountError &&
        error.code.startsWith('invitation_') &&
        invitation.refusal(error)
      ) {
        clear()
        return
      }
      if (method === 'verified' && selected.value && cmd.action !== 'deletion') clear()
      if (!selected.value) {
        snapshot.value = undefined
      }
      if (error instanceof AccountError && error.code === 'fresh_authentication_required')
        fresh.value = true
      if (error instanceof AccountError && error.status === 401 && s.account) {
        await refreshSession(s.account.id, version)
        if (version !== generation) return
      }
      if (['logout', 'login', 'provider', 'passkey'].includes(cmd.action))
        selected.value = undefined
      problem.value = error
    } finally {
      if (version === generation) pending.value = false
    }
  }
  function discardLinks(event: PageTransitionEvent) {
    if (event.persisted) {
      mail.value = undefined
      invitation.forget()
      generation++
      controller?.abort()
      clear()
      snapshot.value = undefined
    }
  }
  function restore(event: PageTransitionEvent) {
    if (event.persisted) void reload()
  }
  onMounted(() => {
    if (config.mobile?.signal?.aborted) closeSession()
    config.mobile?.signal?.addEventListener('abort', closeSession)
    window.addEventListener('pageshow', restore)
    window.addEventListener('pagehide', discardLinks)
    void reload()
  })
  watch(
    actions,
    () => {
      void reload()
    },
    { deep: true },
  )
  onUnmounted(() => {
    config.mobile?.signal?.removeEventListener('abort', closeSession)
    window.removeEventListener('pageshow', restore)
    window.removeEventListener('pagehide', discardLinks)
    controller?.abort()
    generation++
    invitation.forget()
    clear()
    mail.value = undefined
    snapshot.value = undefined
  })
  return reactive({
    snapshot,
    combined,
    preview: invitation.preview,
    invitationFailed: invitation.failed,
    canConfirm: invitation.canConfirm,
    confirmation: computed(() =>
      mail.value?.action === 'confirmation' ? mail.value.token : undefined,
    ),
    invitationAction,
    withdrawDeletion,
    signOut: () => signOut(),
    closed,
    lost: () => (config.mobile ? invalidate() : reload()),
    returning,
    mobile: !!config.mobile,
    loginReturn,
    retryReturn,
    login,
    failed: computed(() => !!problem.value || notice.value === 'invalidInput'),
    verified,
    choices,
    selected,
    verification,
    identity: identity.state,
    message,
    deletionMessage: computed(() =>
      deletionNotice.value && !selected.value && !pending.value && snapshot.value?.deletion
        ? message.value
        : '',
    ),
    profileIssue,
    pending,
    result,
    reload,
    choose,
    dismiss,
    submit,
    sendConfirmationMail,
    saveProfile,
    sessions,
    logoutOthers: sessions ? logoutOthers : undefined,
    canLogoutOthers: canEndSessions,
    logoutOthersFailed,
    logoutAll,
    logoutAllCount,
  })
}
export type AccountState = ReturnType<typeof useAccounts>
export type { InvitationManager } from './management'
