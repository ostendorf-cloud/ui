// SPDX-License-Identifier: Apache-2.0
import type { ComputedRef, InjectionKey } from 'vue'
export const settingsActive: InjectionKey<ComputedRef<boolean>> = Symbol()

/** Set inside the appearance card of CustomAccountPage. The switches then add their own tile. */
export const accountAppearance: InjectionKey<true> = Symbol()
