// SPDX-License-Identifier: Apache-2.0
export interface AiModel {
  protocol: 'openai' | 'claude'
  endpoint: string
  name: string
}
export interface AiSelection extends AiModel {
  id: string
  provider: string
  country: string
  eligible: boolean
}
export interface AiSettings {
  subject: string
  kind: 'person' | 'organization'
  displayName: string
  operator?: AiSelection
  own?: AiSelection & { hasKey: boolean }
  consent?: string
}
export interface AiPolicy {
  edit: boolean
  allowOwn: boolean
  approve: (model: AiModel) => boolean
  localEndpoints?: readonly string[]
}
export interface AiRequest {
  id: string
  subject: string
}
export type AiEntry = AiModel & ({ retain: true } | { retain: false; key: string })
export type AiSave = AiRequest & { entry: AiEntry }
export type AiTarget = AiRequest & { selection: string }
export type AiTest = AiSave | AiTarget
export interface AiDisclosure {
  selection: string
  data: string
}
export interface AiUsage {
  today: number
  limit: number | null
}
export const diagnostics = [
  'success',
  'refused',
  'unknown',
  'invalidAddress',
  'unreachable',
  'schema',
  'tools',
  'limited',
  'truncated',
  'budget',
  'inconclusive',
] as const
export type AiDiagnostic = (typeof diagnostics)[number]
export type AiStatus = AiRequest & { result: AiDiagnostic | 'pending' | 'updated' | 'failed' }
export type AiLabels = Record<
  | 'title'
  | 'person'
  | 'organization'
  | 'viewer'
  | 'editor'
  | 'operator'
  | 'missing'
  | 'unavailable'
  | 'own'
  | 'empty'
  | 'forbidden'
  | 'invalid'
  | 'current'
  | 'none'
  | 'enable'
  | 'disable'
  | 'off'
  | 'on'
  | 'waiting'
  | 'used'
  | 'limit'
  | 'unlimited'
  | 'exhausted'
  | 'stored'
  | 'absent'
  | 'retain'
  | 'required'
  | 'protocol'
  | 'openai'
  | 'claude'
  | 'endpoint'
  | 'address'
  | 'name'
  | 'key'
  | 'preset'
  | 'draft'
  | 'test'
  | 'selected'
  | 'cost'
  | 'save'
  | 'cancel'
  | 'close'
  | 'remove'
  | 'confirm'
  | 'fallback'
  | 'pending'
  | 'success'
  | 'refused'
  | 'unknown'
  | 'invalidAddress'
  | 'unreachable'
  | 'schema'
  | 'tools'
  | 'limited'
  | 'truncated'
  | 'budget'
  | 'inconclusive'
  | 'failed'
  | 'updated',
  string
> & { location?: string }

export interface AiPresentation {
  /** A sentence describing what AI does in this app. */
  purpose: string
  modelHeading: string
  connect: string
  edit: string
  models?: Partial<Record<'operator' | 'own', { name: string; location: string; receiver: string }>>
  areas?: {
    heading: string
    onLabel?: string
    offLabel?: string
    entries: readonly { label: string; enabled: boolean; pending?: string }[]
  }
  sharing: {
    heading: string
    detailsLabel?: string
    sent: { label: string; items: readonly string[] }
    replaced: { label: string; items: readonly string[] }
    never: { label: string; items: readonly string[] }
    documentation: { href: string; label: string }
  }
  /** Short confirmation shown beside the receiver and location before enabling. */
  consent: string
}
