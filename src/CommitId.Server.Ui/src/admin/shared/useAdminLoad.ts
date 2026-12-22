import { useTideCloak } from '@tidecloak/react'
import type { HttpClient } from '../../api/httpClient.ts'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'
import { useLoad } from '../../hooks/useLoad.ts'

/**
 * useLoad for TideCloak's admin API: loads one thing as soon as TideCloak has started.
 *
 *   const role = useAdminLoad((admin, signal) => getRole(admin, key, signal))
 */
export function useAdminLoad<T>(load: (admin: HttpClient, signal: AbortSignal) => Promise<T>) {
  const admin = useTideCloakAdmin()
  const { isInitializing } = useTideCloak()
  return useLoad(signal => load(admin, signal), { loadInitially: !isInitializing })
}
