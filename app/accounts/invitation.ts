// SPDX-License-Identifier: Apache-2.0
import { computed, ref, shallowRef } from 'vue'
import { AccountError, type Schema } from './client'
import type { operations } from './operations'
import type { MailLink } from './index'

type Preview = Schema['InvitationPreview']
type Api = ReturnType<typeof operations>
export const validProof = (value: string) => /^[A-Za-z0-9_-]{43}$/.test(value)

export function useInvitation(link: MailLink | undefined, enabled: () => boolean) {
  let token = link?.action === 'invitation' ? link.token : undefined
  let confirmation: string | undefined
  let resume = false
  const preview = shallowRef<Preview>()
  const failed = ref(false)
  const active = computed(
    () => preview.value?.status === 'open' || preview.value?.status === 'confirmation',
  )
  function forget() {
    resume = false
    token = confirmation = undefined
    preview.value = undefined
    failed.value = false
  }
  function show(value: Preview) {
    if (!['open', 'confirmation', 'mismatch'].includes(value.status)) {
      forget()
      preview.value = {
        status: ['accepted', 'expired', 'exhausted', 'revoked'].includes(value.status)
          ? value.status
          : 'invalid',
      }
    } else preview.value = value
  }
  function refusal(error: unknown) {
    if (!(error instanceof AccountError)) return false
    const status = error.code.replace(/^invitation_/, '')
    if (!error.code.startsWith('invitation_') && error.status !== 404) return false
    if (
      status === 'expired' ||
      status === 'revoked' ||
      status === 'exhausted' ||
      status === 'confirmation' ||
      status === 'mismatch'
    )
      show({ status })
    else show({ status: 'invalid' })
    return true
  }
  async function read(api: Api, signed: boolean, current: () => boolean, proof?: string) {
    if (!enabled()) return
    failed.value = false
    if (token === undefined && !signed) {
      preview.value = undefined
      return
    }
    if (token !== undefined && !validProof(token)) {
      show({ status: 'invalid' })
      return
    }
    const direct = token !== undefined
    preview.value = undefined
    try {
      const data = await api.preview(direct ? { token, confirmation: proof ?? confirmation } : {})
      if (!current()) return
      if (!direct && data.status === 'invalid' && !resume) return
      if (proof && data.status === 'open') confirmation = proof
      show(data)
    } catch (error) {
      if (
        !current() ||
        (!direct &&
          !resume &&
          error instanceof AccountError &&
          [400, 401, 403, 404].includes(error.status))
      )
        return
      if (!refusal(error)) failed.value = true
    }
  }
  function handoff() {
    forget()
    resume = true
  }
  return {
    preview,
    active,
    failed,
    read,
    refusal,
    forget,
    handoff,
    show,
    proof: () => (token ? { token, confirmation } : undefined),
    canConfirm: computed(() => preview.value?.status === 'confirmation' && !!token),
  }
}
