import type { HttpClient } from '../../api/httpClient.ts'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { getRealmRole } from '../../api/tidecloak/roles.ts'
import { grantRealmRoles, listUserRealmRoles } from '../../api/tidecloak/users.ts'
import type { Role } from '../roles/role.ts'

// Giving users roles (see roles/role.ts): the only way a user reaches a repo. Screens call these, never the role
// or user API directly. `admin` is the client from useTideCloakAdmin().

/**
 * Gives the user the role, within a repo or global. With governance on, they hold it only once it's approved.
 *
 * The outcome is checked, not taken from the status code alone: unless the user now holds the role, the grant is
 * reported as waiting for approval.
 */
export async function assignRole(admin: HttpClient, userId: string, role: Role): Promise<WriteOutcome> {
  const realmRole = await getRealmRole(admin, role.realmRoleName)
  const outcome = await grantRealmRoles(admin, userId, [realmRole])
  if (outcome === 'pending-approval') return outcome
  return (await listUserRoleNames(admin, userId)).has(realmRole.name) ? 'applied' : 'pending-approval'
}

/**
 * The realm roles the user has been given directly, by name (Role.realmRoleName, e.g. "repo::a::developer"): what
 * assignRole gives, and checks for. Not ones the user reaches through a group.
 */
export async function listUserRoleNames(admin: HttpClient, userId: string, signal?: AbortSignal): Promise<ReadonlySet<string>> {
  return new Set((await listUserRealmRoles(admin, userId, signal)).map(realmRole => realmRole.name))
}
