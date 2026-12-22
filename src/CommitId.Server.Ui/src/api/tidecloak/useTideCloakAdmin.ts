import { useTideCloak } from '@tidecloak/react'
import { encodedPath, type HttpClient } from '../httpClient.ts'
import { useHttpClient } from '../useHttpClient.ts'

/**
 * A client for TideCloak's admin API on this app's realm. The user needs the matching realm-management roles, or
 * the server answers 403.
 */
export function useTideCloakAdmin(): HttpClient {
  const { baseURL, getConfig } = useTideCloak()
  const realm: unknown = getConfig().realm
  // Empty until TideCloak has loaded its config; there's no token to send before then anyway.
  const base = baseURL && typeof realm === 'string' ? baseURL + encodedPath`/admin/realms/${realm}` : ''
  return useHttpClient(base)
}
