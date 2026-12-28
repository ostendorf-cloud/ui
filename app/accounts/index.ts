// SPDX-License-Identifier: Apache-2.0
import type { Router } from 'vue-router'
import { toRaw, computed, ref, shallowRef, onMounted, onUnmounted, watch, reactive } from 'vue'
import {
  commands,
  fields,
  type AccountActions,
  type AccountLabels,
  type Command,
  type Snapshot,
  type ProfileChange,
} from './actions'
import { AccountError, type AccountConfig, type Schema } from './client'
import { operations, type Result, type Values } from './operations'

export type { AccountConfig, Schema } from './client'
export { accountClient } from './client'
export type {
  AccountActions,
  AccountLabels,
  Command,
  ProfileAccount,
  ProfileLabels,
  ProfileChange,
} from './actions'

export type MailLink = { action: 'confirmEmail' | 'reset'; token: string }

export async function takeMailLink(
  router: Router,
  action: MailLink['action'],
): Promise<MailLink | undefined> {
  await router.isReady()
  const { path, query, hash } = router.currentRoute.value
  if (!hash) return
  const token = hash.slice(1)
  const failure = await router.replace({ path, query, hash: '' })
  if (failure || location.hash) return
  return { action, token }
}

export function useAccounts(
  config: AccountConfig,
  labels: () => AccountLabels,
  actions: () => AccountActions = () => ({}),
  link?: MailLink,
) {
  let api: ReturnType<typeof operations>
  let generation = 0
  let controller: AbortController | undefined
  let challenge = ''
  const mail = shallowRef(link)
  const snapshot = shallowRef<Snapshot>()
  const pending = ref(false)
  const selected = shallowRef<Command>()
  const result = shallowRef<Result>({})
  const problem = shallowRef<unknown>()
  const notice = ref<'success' | 'accepted' | 'invalidInput'>()
  const fresh = ref(false)
  const choices = computed(() =>
    snapshot.value ? commands(snapshot.value, actions(), mail.value?.action) : [],
  )
  const verification = computed(() => {
    const s = snapshot.value
    if (!s?.methods) return []
    const providers = s.offered.providers.filter((p) =>
      s.methods!.identities.items.some((i) => i.provider?.id === p.id),
    )
    return [
      ...(selected.value?.action === 'deletion' || fresh.value
        ? []
        : [{ id: 'recent', label: labels().recent }]),
      ...(s.methods.password_set ? [{ id: 'password', label: labels().currentPassword }] : []),
      ...(s.passkeys.length ? [{ id: 'passkey', label: labels().passkey }] : []),
      ...providers.map((p) => ({ id: 'provider:' + p.id, label: p.display_name })),
    ]
  })
  const profileIssue = ref<'invalidName' | 'invalidPicture' | 'large'>()
  const message = computed(() => {
    const l = labels()
    if (pending.value) return l.pending
    if (profileIssue.value && l.editor) return l.editor[profileIssue.value]
    const e = problem.value
    if (e instanceof AccountError) {
      if (!e.status && (e.code === 'unsupported' || e.code === 'canceled')) return l[e.code]
      if (e.code && Object.hasOwn(l.problems, e.code)) return l.problems[e.code]
    }
    if (e instanceof DOMException && ['NotAllowedError', 'AbortError'].includes(e.name))
      return l.canceled
    return e ? l.error : notice.value ? l[notice.value] : ''
  })
  async function refreshSession(accountId: string, version: number) {
    try {
      const next = await api.load(actions())
      if (version !== generation) return
      if (next.account?.id !== accountId) {
        clear()
        snapshot.value = next
      }
    } catch {
      if (version !== generation) return
      clear()
      snapshot.value = undefined
    }
  }
  async function saveProfile(change: ProfileChange) {
    const s = snapshot.value
    if (
      !labels().editor ||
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
          profileIssue.value = 'name' in change ? 'invalidName' : 'invalidPicture'
        if (error.code === 'large') profileIssue.value = 'large'
      }
      problem.value = error
      return false
    } finally {
      if (version === generation) pending.value = false
    }
  }
  function clear() {
    profileIssue.value = undefined
    selected.value = undefined
    result.value = {}
    challenge = ''
    fresh.value = false
    notice.value = undefined
    problem.value = undefined
  }
  async function reload() {
    const version = ++generation
    clear()
    snapshot.value = undefined
    pending.value = true
    try {
      controller?.abort()
      controller = new AbortController()
      api = operations(config, controller.signal, !!labels().editor)
      const next = await api.load(actions())
      if (version === generation) snapshot.value = next
    } catch (error) {
      if (version === generation) problem.value = error
    } finally {
      if (version === generation) pending.value = false
    }
  }
  function choose(cmd: Command) {
    if (
      pending.value ||
      selected.value ||
      result.value.secret ||
      result.value.codes ||
      !choices.value.includes(toRaw(cmd))
    )
      return
    clear()
    selected.value = toRaw(cmd)
    if (cmd.action === 'logout') void submit({})
  }
  function dismiss() {
    if (result.value.secret || result.value.codes) {
      result.value = {}
      return
    }
    if (pending.value) return
    if (selected.value && selected.value.action === mail.value?.action) mail.value = undefined
    clear()
  }
  async function submit(v: Values, method = 'recent') {
    const cmd = selected.value
    const s = snapshot.value
    if (!cmd || pending.value || !s) return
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
    const factor =
      cmd.action === 'complete' || (cmd.proof && method !== 'recent' && s.methods?.totp_enabled)
    problem.value = undefined
    notice.value = 'invalidInput'
    const passwordLength = v.newPassword && Array.from(v.newPassword).length
    if (
      fields(cmd.action).some((key) => !v[key]) ||
      (passwordLength && (passwordLength < 10 || passwordLength > 200)) ||
      (v.otp && !/^\d{6}$/.test(v.otp)) ||
      (v.email && !/^[^\s@]+@[^\s@]+$/.test(v.email))
    )
      return
    if (cmd.proof && !verification.value.some((choice) => choice.id === method)) return
    if (factor) {
      if (v.otp) proof.totp_code = v.otp
      else if (v.recovery) proof.recovery_code = v.recovery
      else if (method !== 'passkey') return
    }
    if (cmd.proof && method === 'password') {
      if (!v.currentPassword) return
      proof.current_password = v.currentPassword
    }
    notice.value = undefined
    pending.value = true
    try {
      if (cmd.proof && method !== 'recent' && method !== 'password') {
        proof.challenge = await api.verify(
          cmd.proof,
          method === 'passkey' ? undefined : method.slice(9),
        )
        if (version !== generation) return
      }
      const response = await api.run(
        cmd,
        v,
        proof,
        cmd.action === 'complete' ? challenge : (mail.value?.token ?? ''),
      )
      if (version !== generation) return
      clear()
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
      const endsSession = ['logout', 'deletion', 'change_password'].includes(cmd.action)
      if (cmd.action === mail.value?.action || endsSession) mail.value = undefined
      if (endsSession) {
        snapshot.value = { offered: s.offered, keys: [], passkeys: [] }
      } else {
        if (response.secret || response.codes) result.value = response
        const next = await api.load(actions(), (account) => {
          if (version === generation && account.id !== s.account?.id) result.value = {}
        })
        if (version !== generation) return
        snapshot.value = next
        if (!next.account) result.value = {}
      }
      notice.value = cmd.action === 'deletion' ? 'accepted' : 'success'
    } catch (error) {
      if (version !== generation) return
      if (!selected.value) {
        snapshot.value = undefined
      }
      if (error instanceof AccountError && error.code === 'fresh_authentication_required')
        fresh.value = true
      if (error instanceof AccountError && error.status === 401 && s.account) {
        await refreshSession(s.account.id, version)
        if (version !== generation) return
      }
      if (cmd.action === 'logout') selected.value = undefined
      problem.value = error
    } finally {
      if (version === generation) pending.value = false
    }
  }
  onMounted(() => {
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
    controller?.abort()
    generation++
    clear()
    mail.value = undefined
    snapshot.value = undefined
  })
  return reactive({
    snapshot,
    choices,
    selected,
    verification,
    message,
    profileIssue,
    pending,
    result,
    reload,
    choose,
    dismiss,
    submit,
    saveProfile,
  })
}
export type AccountState = ReturnType<typeof useAccounts>
