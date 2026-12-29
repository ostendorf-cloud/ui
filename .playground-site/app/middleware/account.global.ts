// SPDX-License-Identifier: Apache-2.0
import { matchesProviderReturnPath } from '#ui/accounts'
export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server || !to.path.startsWith('/account/')) return
  if (matchesProviderReturnPath(to.path, '/account/return')) return
  if (to.path.startsWith('/account/sign-in')) return
  if (sessionStorage.getItem('demo-flow') === 'signed') return
  const router = useRouter()
  if (useNuxtApp().isHydrating) {
    onNuxtReady(() => {
      if (router.currentRoute.value.path === to.path) void router.replace('/account/sign-in/')
    })
    return
  }
  return navigateTo('/account/sign-in/')
})
