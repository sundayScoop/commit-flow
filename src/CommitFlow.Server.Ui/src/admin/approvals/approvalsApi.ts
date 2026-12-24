import type { HttpClient } from '../../api/httpClient.ts'
import { listPendingChangeRequests } from '../../api/tidecloak/changeRequests.ts'
import { getUser, type TideCloakUser } from '../../api/tidecloak/users.ts'
import { listAppRealmRoles } from '../roles/rolesApi.ts'
import { isAboutExistingUser, knownRoles, toApproval, type Approval } from './approval.ts'

// Loading the Approvals page.

/** The pending change requests the page shows, oldest first. TideCloak returns every kind; others are dropped here. */
export async function listApprovals(admin: HttpClient, signal?: AbortSignal): Promise<Approval[]> {
  const approvals = await findApprovals(admin, signal)
  const users = await getUsers(admin, approvals.filter(isAboutExistingUser).map(a => a.changeRequest.entityId), signal)
  return approvals
    .map(approval => (isAboutExistingUser(approval)
      ? { ...approval, user: users.get(approval.changeRequest.entityId ?? '') }
      : approval))
    .sort((a, b) => time(a) - time(b))
}

/** How many pending change requests the page shows. Lighter than the list: no user lookups. */
export async function countApprovals(admin: HttpClient, signal?: AbortSignal): Promise<number> {
  return (await findApprovals(admin, signal)).length
}

async function findApprovals(admin: HttpClient, signal?: AbortSignal): Promise<Approval[]> {
  const [changeRequests, roles] = await Promise.all([
    listPendingChangeRequests(admin, signal),
    listAppRealmRoles(admin, signal),
  ])
  const known = knownRoles(roles)
  return changeRequests
    .map(changeRequest => toApproval(changeRequest, known))
    .filter((approval): approval is Approval => approval !== null)
}

// The users with these ids. One that can't be fetched is left out.
async function getUsers(admin: HttpClient, ids: (string | undefined)[], signal?: AbortSignal): Promise<Map<string, TideCloakUser>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))]
  const found = await Promise.all(unique.map(id => getUser(admin, id, signal).catch(() => null)))
  return new Map(found.filter((user): user is TideCloakUser => user !== null).map(user => [user.id, user]))
}

function time(approval: Approval): number {
  const { createdAt } = approval.changeRequest
  return createdAt === undefined ? 0 : new Date(createdAt).getTime() || 0
}
