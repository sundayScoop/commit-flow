import type { HttpClient } from '../../api/httpClient.ts'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { getRealmRole } from '../../api/tidecloak/roles.ts'
import { grantRealmRoles, listUserRealmRoles } from '../../api/tidecloak/users.ts'
import type { Role } from '../roles/role.ts'

// Giving users roles. Screens call these, never the role or user API directly.

/** Gives the user a role. Checks that they now hold it; if not, it's reported as waiting for approval. */
export async function assignRole(admin: HttpClient, userId: string, role: Role): Promise<WriteOutcome> {
  const realmRole = await getRealmRole(admin, role.realmRoleName)
  const outcome = await grantRealmRoles(admin, userId, [realmRole])
  if (outcome === 'pending-approval') return outcome
  return (await listUserRoleNames(admin, userId)).has(realmRole.name) ? 'applied' : 'pending-approval'
}

/** The names of the realm roles given to the user directly, not through a group. */
export async function listUserRoleNames(admin: HttpClient, userId: string, signal?: AbortSignal): Promise<ReadonlySet<string>> {
  return new Set((await listUserRealmRoles(admin, userId, signal)).map(realmRole => realmRole.name))
}
