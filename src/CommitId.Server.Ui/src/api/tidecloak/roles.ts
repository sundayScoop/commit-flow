import { encodedPath, type HttpClient } from '../httpClient.ts'
import type { Page, PageRequest } from '../paging.ts'
import { writeOutcome, type WriteOutcome } from './changeRequests.ts'
import { getPage } from './getPage.ts'

// Realm roles in TideCloak's admin API. Each function takes the admin client from useTideCloakAdmin().
// Reading needs view-realm; creating and deleting need manage-realm (both realm-management roles).

/** The fields of TideCloak's RoleRepresentation this app reads. */
export type RealmRole = {
  id: string
  name: string
  description?: string
}

/**
 * Realm roles whose name or description contains `search` (case-insensitive; the server builds a SQL LIKE
 * from it, so '%' and '_' may act as wildcards); an empty search lists every role.
 */
export function searchRealmRoles(admin: HttpClient, search: string, page: PageRequest): Promise<Page<RealmRole>> {
  return getPage<RealmRole>(admin, '/roles', { search: search || undefined, briefRepresentation: true }, page)
}

const ROLE_PAGE_SIZE = 100

/** Every realm role matching `search` (as searchRealmRoles matches), fetched page by page. */
export async function listRolesMatching(admin: HttpClient, search: string, signal?: AbortSignal): Promise<RealmRole[]> {
  const roles: RealmRole[] = []
  for (let first = 0; ; first += ROLE_PAGE_SIZE) {
    const page = await searchRealmRoles(admin, search, { first, max: ROLE_PAGE_SIZE, signal })
    roles.push(...page.items)
    if (!page.hasMore) return roles
  }
}

/** One realm role, by its exact name. Rejects with a 404 HttpError when there is none. */
export function getRealmRole(admin: HttpClient, name: string, signal?: AbortSignal): Promise<RealmRole> {
  return admin.get<RealmRole>(encodedPath`/roles/${name}`, { signal })
}

/**
 * Deletes a realm role, by its exact name: whoever holds it loses it. Needs manage-realm. With governance on, it is
 * gone only once its change request is committed.
 */
export async function deleteRealmRole(admin: HttpClient, name: string): Promise<WriteOutcome> {
  return writeOutcome(await admin.send('DELETE', encodedPath`/roles/${name}`))
}

/** Creates a realm role. With governance on, it exists only once its change request is committed. */
export async function createRealmRole(admin: HttpClient, role: { name: string; description?: string }): Promise<WriteOutcome> {
  return writeOutcome(await admin.send('POST', '/roles', { body: role }))
}
