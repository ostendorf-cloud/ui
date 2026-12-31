// SPDX-License-Identifier: Apache-2.0
import { computed, ref, shallowRef, watch, onUnmounted, reactive } from 'vue'
import { AccountError, type AccountConfig, type Schema } from './client'
import { operations } from './operations'

export interface InvitationManager {
  /** Scope of the app, for example the ID of an organization. */
  scope?: string
  /** Hides the form when false. The server decides. */
  create?: boolean
  /** Hides the revoke buttons when false. The server decides. */
  revoke?: boolean
  inviter: string
  choices: { purpose: string; payload: unknown }[]
}
export function useManagement(
  props: { config: AccountConfig; manager: InvitationManager; locale: string },
  lost: () => void,
) {
  const items = shallowRef<Schema['InvitationMetadata'][]>([])
  const pending = ref(false)
  const admitted = ref(false)
  const denied = ref(false)
  const failed = ref(false)
  const link = ref('')
  const notice = ref<'copied' | 'copyFailed' | 'sent' | 'revoked'>()
  const invalid = ref(false)
  const delivery = ref<'mail' | 'link'>('link')
  const email = ref('')
  const expiry = ref('')
  const choice = ref('0')
  let controller = new AbortController()
  function clear() {
    controller.abort()
    admitted.value = false
    items.value = []
    notice.value = undefined
    link.value = email.value = expiry.value = ''
    choice.value = '0'
    invalid.value = denied.value = pending.value = false
  }
  async function run(action: 'list' | 'create' | 'revoke', id?: string) {
    if (pending.value || (!admitted.value && action !== 'list')) return
    const { signal } = controller
    const api = operations(props.config, signal)
    pending.value = true
    failed.value = invalid.value = false
    notice.value = undefined
    try {
      if (action === 'create') {
        const option = props.manager.choices[Number(choice.value)]
        const date = new Date(expiry.value)
        if (
          !option ||
          !(date.getTime() > Date.now()) ||
          (delivery.value === 'mail' && !/^[^\s@]+@[^\s@]+$/.test(email.value))
        ) {
          invalid.value = true
          return
        }
        link.value = ''
        const result = await api.create({
          scope: props.manager.scope,
          purpose: option.purpose,
          payload: option.payload,
          inviter: props.manager.inviter,
          delivery: delivery.value,
          email: delivery.value === 'mail' ? email.value : undefined,
          locale: props.locale.startsWith('de') ? 'de' : 'en',
          expires_at: date.toISOString(),
        })
        signal.throwIfAborted()
        if (delivery.value === 'link') link.value = result.link ?? ''
        else notice.value = 'sent'
        email.value = ''
      } else if (action === 'revoke' && id) {
        link.value = ''
        await api.revoke(id, props.manager.scope)
        signal.throwIfAborted()
        notice.value = 'revoked'
      }
      items.value = []
      const list = await api.list(props.manager.scope)
      signal.throwIfAborted()
      admitted.value = true
      denied.value = false
      items.value = list
    } catch (error) {
      if (signal.aborted) return
      if (error instanceof AccountError && [401, 403, 404].includes(error.status)) {
        clear()
        controller = new AbortController()
        denied.value = true
        if (error.status === 401) lost()
      } else failed.value = true
    } finally {
      if (!signal.aborted) pending.value = false
    }
  }
  async function copy() {
    if (!link.value || pending.value) return
    const { signal } = controller
    pending.value = true
    try {
      await navigator.clipboard.writeText(link.value)
      if (!signal.aborted) notice.value = 'copied'
    } catch {
      if (!signal.aborted) notice.value = 'copyFailed'
    } finally {
      if (!signal.aborted) pending.value = false
    }
  }
  watch(
    () => [props.manager, props.config],
    () => {
      clear()
      controller = new AbortController()
      void run('list')
    },
    { immediate: true, deep: true },
  )
  onUnmounted(clear)
  return reactive({
    items,
    admitted,
    pending,
    denied,
    failed,
    link,
    notice,
    invalid,
    delivery,
    email,
    expiry,
    choice,
    run,
    copy,
  })
}

export function useSessionPages(
  accountId: () => string | undefined,
  read: (cursor?: string) => Promise<Schema['SessionPage']>,
  lost: () => void,
) {
  const items = shallowRef<Schema['SessionInfo'][]>()
  const pending = ref(false)
  const failed = ref(false)
  const cursor = ref('')
  const seen = new Set<string>()
  let generation = 0
  function reset() {
    generation++
    items.value = undefined
    cursor.value = ''
    pending.value = failed.value = false
    seen.clear()
  }
  watch(accountId, reset, { flush: 'sync' })
  onUnmounted(reset)
  async function load() {
    if (!accountId() || pending.value || (items.value && !cursor.value)) return
    const version = generation
    pending.value = true
    try {
      const page = await read(cursor.value || undefined)
      if (version !== generation) return
      if (typeof page.next_cursor !== 'string' || seen.has(page.next_cursor))
        throw new AccountError(0)
      if (page.next_cursor) seen.add(page.next_cursor)
      items.value = [...(items.value ?? []), ...page.items]
      cursor.value = page.next_cursor
      failed.value = false
    } catch (error) {
      if (version !== generation) return
      if (error instanceof AccountError && error.status === 401) lost()
      else failed.value = true
    } finally {
      if (version === generation) pending.value = false
    }
  }
  async function refresh() {
    reset()
    await load()
  }
  return reactive({ items, pending, failed, more: computed(() => !!cursor.value), load, refresh })
}
