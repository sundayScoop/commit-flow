import type { HttpClient } from '../../api/httpClient.ts'
import { listPendingChangeRequests } from '../../api/tidecloak/changeRequests.ts'
import { listRolesMatching } from '../../api/tidecloak/roles.ts'
import { getUser, type TideCloakUser } from '../../api/tidecloak/users.ts'
import { repoOfRealmRole, repoRoleName, type Repo } from '../repos/repo.ts'
import { isAboutExistingUser, toApproval, type Approval } from './approval.ts'

// Loading the Approvals page. `admin` is the client from useTideCloakAdmin(). Approving and denying use
// approveChangeRequest / denyChangeRequest from api/tidecloak/changeRequests.ts directly.


/**
 * The pending change requests the page shows (repo changes and user accounts), oldest first. TideCloak returns every
 * pending request; the others are dropped here and never reach the screen (see approval.ts).
 */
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
  const [changeRequests, repoRolesById] = await Promise.all([
    listPendingChangeRequests(admin, signal),
    getRepoRolesById(admin, signal),
  ])
  return changeRequests
    .map(changeRequest => toApproval(changeRequest, repoRolesById))
    .filter((approval): approval is Approval => approval !== null)
}

// Every repository role, and every role within a repository, by id: a request may name a role by id rather
// than by name.
async function getRepoRolesById(admin: HttpClient, signal?: AbortSignal): Promise<Map<string, Repo>> {
  const byId = new Map<string, Repo>()
  for (const role of await listRolesMatching(admin, repoRoleName(''), signal)) {
    const repo = repoOfRealmRole(role.name)
    if (repo) byId.set(role.id, repo)
  }
  return byId
}

// The users with these ids, each fetched once. One that can't be fetched is left out: the page shows its id.
async function getUsers(admin: HttpClient, ids: (string | undefined)[], signal?: AbortSignal): Promise<Map<string, TideCloakUser>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))]
  const found = await Promise.all(unique.map(id => getUser(admin, id, signal).catch(() => null)))
  return new Map(found.filter((user): user is TideCloakUser => user !== null).map(user => [user.id, user]))
}

function time(approval: Approval): number {
  const { createdAt } = approval.changeRequest
  return createdAt === undefined ? 0 : new Date(createdAt).getTime() || 0
}
