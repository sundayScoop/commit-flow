import type { HttpClient } from '../../../api/httpClient.ts'
import type { Page, PageRequest } from '../../../api/paging.ts'
import type { WriteOutcome } from '../../../api/tidecloak/changeRequests.ts'
import { getRealmRole, listRealmRoleUsers } from '../../../api/tidecloak/roles.ts'
import { grantRealmRoles, listUserRealmRoles, searchUsers, type TideCloakUser } from '../../../api/tidecloak/users.ts'
import { repoRoleName } from '../../repos/repo.ts'

// The users with access to a repository: those holding its realm role (see repos/repo.ts). Screens call these,
// never the role or user API directly. `admin` is the client from useTideCloakAdmin().

/** A user found when adding someone, and whether they can already use the repo. */
export type UserToAdd = { user: TideCloakUser; hasAccess: boolean }

const MEMBER_PAGE_SIZE = 100

/**
 * Users with access to the repo whose username, first name, last name or email contains `query`
 * (case-insensitive), as the dashboard's user search matches; an empty query lists them all.
 *
 * TideCloak can list a role's users but not search them, so this fetches every one and filters here.
 */
export async function searchRepoUsers(
  admin: HttpClient,
  repoName: string,
  query: string,
  { first, max, signal }: PageRequest,
): Promise<Page<TideCloakUser>> {
  const matches = (await listRepoUsers(admin, repoName, signal)).filter(user => matchesSearch(user, query))
  return { items: matches.slice(first, first + max), hasMore: matches.length > first + max }
}

/** Users matching `query` (searched as on the dashboard), each marked with whether they already have access. */
export async function searchUsersToAdd(
  admin: HttpClient,
  repoName: string,
  query: string,
  page: PageRequest,
): Promise<Page<UserToAdd>> {
  const [users, members] = await Promise.all([
    searchUsers(admin, query, page),
    listRepoUsers(admin, repoName, page.signal),
  ])
  const memberIds = new Set(members.map(member => member.id))
  return { items: users.items.map(user => ({ user, hasAccess: memberIds.has(user.id) })), hasMore: users.hasMore }
}

/**
 * Gives the user the repo's realm role. With governance on, they have access only once it's approved.
 *
 * The outcome is checked, not taken from the status code alone: unless the user now holds the role, the grant
 * is reported as waiting for approval.
 */
export async function grantRepoAccess(admin: HttpClient, repoName: string, userId: string): Promise<WriteOutcome> {
  const role = await getRealmRole(admin, repoRoleName(repoName))
  const outcome = await grantRealmRoles(admin, userId, [role])
  if (outcome === 'pending-approval') return outcome
  const roles = await listUserRealmRoles(admin, userId)
  return roles.some(held => held.name === role.name) ? 'applied' : 'pending-approval'
}

// Everyone holding the repo's role, fetched page by page.
async function listRepoUsers(admin: HttpClient, repoName: string, signal?: AbortSignal): Promise<TideCloakUser[]> {
  const users: TideCloakUser[] = []
  for (let first = 0; ; first += MEMBER_PAGE_SIZE) {
    const page = await listRealmRoleUsers(admin, repoRoleName(repoName), { first, max: MEMBER_PAGE_SIZE, signal })
    users.push(...page.items)
    if (!page.hasMore) return users
  }
}

function matchesSearch(user: TideCloakUser, query: string): boolean {
  const needle = query.toLowerCase()
  return [user.username, user.firstName, user.lastName, user.email].some(field => field?.toLowerCase().includes(needle))
}
