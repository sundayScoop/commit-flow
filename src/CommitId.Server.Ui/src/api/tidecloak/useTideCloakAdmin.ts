import { useTideCloak } from '@tidecloak/react'
import { encodedPath, type HttpClient } from '../httpClient.ts'
import { useHttpClient } from '../useHttpClient.ts'

/**
 * An HttpClient for TideCloak's admin REST API on this app's realm: paths are relative to
 * /admin/realms/{realm}, e.g. admin.get('/users').
 *
 * The signed-in user needs the matching realm-management roles (view-users, manage-users, ...);
 * without them the server answers 403, which surfaces as an HttpError.
 */
export function useTideCloakAdmin(): HttpClient {
  const { baseURL, getConfig } = useTideCloak()
  const realm: unknown = getConfig().realm
  // Empty until TideCloak has loaded its config; no request can go out before then anyway, as there is no token.
  const base = baseURL && typeof realm === 'string' ? baseURL + encodedPath`/admin/realms/${realm}` : ''
  return useHttpClient(base)
}
