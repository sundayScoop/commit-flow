import { useTideCloak } from '@tidecloak/react'
import type { HttpClient } from '../../api/httpClient.ts'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'
import { useLoad } from '../../hooks/useLoad.ts'

/**
 * useLoad over TideCloak's admin API: loads one thing (e.g. a role, for its edit page) as soon as TideCloak has
 * started (signed out, that shows the sign-in prompt), and again on reload(). `load` is given the admin client first,
 * so an api/ function that takes (admin, ..., signal) fits in a one-line arrow. For a searchable, paged list, use
 * useAdminSearch instead.
 *
 *   const role = useAdminLoad((admin, signal) => getRole(admin, key, signal))
 */
export function useAdminLoad<T>(load: (admin: HttpClient, signal: AbortSignal) => Promise<T>) {
  const admin = useTideCloakAdmin()
  const { isInitializing } = useTideCloak()
  return useLoad(signal => load(admin, signal), { loadInitially: !isInitializing })
}
