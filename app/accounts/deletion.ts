// SPDX-License-Identifier: Apache-2.0
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { accountClient, accountHeader, hostCall, AccountError, type AccountConfig } from './client'
import type { AccountLabels } from './actions'
import type { MailLink } from './index'
import { validProof } from './invitation'
import english from './deletion.en-US.json'
import german from './deletion.de-DE.json'
export type AccountDeletionLabels = Omit<typeof english, 'cleanupFailed'> & {
  cleanupFailed?: string
}
export const accountDeletionLabels = { 'en-US': english, 'de-DE': german } satisfies Record<
  string,
  AccountDeletionLabels
>

export function useDeletionLink(
  config: AccountConfig,
  link: MailLink | undefined,
  labels: () => AccountLabels,
  deleted: () => void,
) {
  let token = link?.action === 'deletion' && validProof(link.token) ? link.token : ''
  const controller = new AbortController()
  const email = ref('')
  const status = ref<HTMLElement>()
  const phase = ref<'pending' | 'ready' | 'invalid' | 'retry' | 'accepted'>('invalid')
  const refusal = ref('')
  const cleanupFailed = ref(false)
  function forget() {
    controller.abort()
    token = ''
    email.value = ''
    refusal.value = ''
    if (phase.value !== 'accepted') phase.value = 'invalid'
  }
  async function request(confirm = false) {
    if (!token || phase.value === 'pending' || (confirm && !email.value)) return
    phase.value = 'pending'
    refusal.value = ''
    const params = { header: accountHeader(config) }
    const body = { token }
    try {
      const api = accountClient(config, controller.signal)
      if (!confirm) {
        const { data } = await api.POST('/v1/account-deletions/preview', { params, body })
        if (!token) return
        if (!data?.email) return forget()
        email.value = data.email
        phase.value = 'ready'
        return
      }
      const { data } = await api.POST('/v1/account-deletions/confirm', { params, body })
      if (!token) return
      if (data?.status !== 'accepted') throw new AccountError(0)
      phase.value = 'accepted'
      forget()
      if (config.mobile) {
        try {
          await hostCall(config.mobile.signOut)
        } catch {
          cleanupFailed.value = true
        }
      }
      await nextTick()
      status.value?.focus()
      if (!cleanupFailed.value) deleted()
    } catch (error) {
      if (!token) return
      if (error instanceof AccountError) {
        if ([400, 404, 410].includes(error.status)) return forget()
        if (confirm && error.status === 409) {
          const l = labels()
          const key = error.reason || error.code
          refusal.value = Object.hasOwn(l.problems, key)
            ? l.problems[key]!
            : error.reason || l.error
          phase.value = 'ready'
          return
        }
      }
      email.value = ''
      phase.value = 'retry'
    }
  }
  onMounted(() => {
    config.mobile?.signal?.addEventListener('abort', forget)
    window.addEventListener('pagehide', forget)
    void request()
  })
  onUnmounted(() => {
    config.mobile?.signal?.removeEventListener('abort', forget)
    window.removeEventListener('pagehide', forget)
    forget()
  })
  return { email, status, phase, refusal, cleanupFailed, request }
}
