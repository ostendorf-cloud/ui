// SPDX-License-Identifier: Apache-2.0
export type AppVersion =
  | { kind: 'release'; value: string; label: string; releaseNotesUrl?: string }
  | { kind: 'build'; value: string; label: string }

export function hasVersion(version?: AppVersion): version is AppVersion {
  return Boolean(version?.value.trim())
}
