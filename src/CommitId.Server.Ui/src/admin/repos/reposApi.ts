import type { HttpClient } from '../../api/httpClient.ts'
import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { createRealmRole, listRolesMatching, type RealmRole } from '../../api/tidecloak/roles.ts'
import { isRoleWithin, rolesIn, type Role } from '../roles/role.ts'
import { listAppRealmRoles } from '../roles/rolesApi.ts'
import { repoFromRole, repoRoleName, type Repo } from './repo.ts'
import type { RepoSummary } from './repoSummary.ts'

// Repositories in TideCloak, as realm roles (see repo.ts). Screens call these, never the role API directly.
// `admin` is the client from useTideCloakAdmin().

/**
 * Repositories whose name starts with `query` (case-insensitive); an empty query lists them all. They are fetched
 * whole and paged here: every page comes back full.
 */
export async function searchRepos(admin: HttpClient, query: string, page: PageRequest): Promise<Page<Repo>> {
  // TideCloak's search matches anywhere in a name or description: "repo:<query>" finds each repository whose name
  // starts with `query`, and some realm roles that aren't repositories, which reposIn leaves out.
  return pageOf(reposIn(await listRolesMatching(admin, repoRoleName(query), page.signal), query), page)
}

/** Every repository, by name: for picking one, e.g. the Roles page's repo filter. */
export async function listRepos(admin: HttpClient, signal?: AbortSignal): Promise<Repo[]> {
  const repos = reposIn(await listRolesMatching(admin, repoRoleName(''), signal), '')
  return repos.sort((a, b) => a.name.localeCompare(b.name))
}

/** A repo, with what it has. */
export type RepoWithSummary = Repo & { summary: RepoSummary }

// TODO(repo-summary): a sample count, so the Git Repos table can be laid out before the lookup exists. Policies
// have no repo since they became repo-agnostic, so which of them count for a repo is still to be decided.
const PLACEHOLDER_POLICY_COUNT = 1

/**
 * The repos searchRepos finds, each with its summary. Its roles are the ones within it, not the global ones (which
 * every repo has). The repos and the roles come from one request for every app role (listAppRealmRoles): a search
 * for "repo:<query>" would miss the roles, as "repo::<repo>::<role>" doesn't contain "repo:<repo>".
 */
export async function searchReposWithSummaries(
  admin: HttpClient,
  query: string,
  page: PageRequest,
): Promise<Page<RepoWithSummary>> {
  const realmRoles = await listAppRealmRoles(admin, page.signal)
  const roles = rolesIn(realmRoles)
  const repos = pageOf(reposIn(realmRoles, query), page)
  return { ...repos, items: repos.items.map(repo => ({ ...repo, summary: summaryOf(repo, roles) })) }
}

/** Creates the repository's realm role. With governance on, it exists only once the change is approved. */
export function createRepo(admin: HttpClient, name: string): Promise<WriteOutcome> {
  return createRealmRole(admin, { name: repoRoleName(name), description: `Git repository ${name}` })
}

// The repositories among `realmRoles` whose name starts with `query` (case-insensitive).
function reposIn(realmRoles: readonly RealmRole[], query: string): Repo[] {
  const prefix = query.toLowerCase()
  return realmRoles
    .map(realmRole => repoFromRole(realmRole.name))
    .filter((repo): repo is Repo => repo !== null && repo.name.toLowerCase().startsWith(prefix))
}

// What the Git Repos table shows about a repo, given roles in reading order: the names of the ones within it.
function summaryOf(repo: Repo, roles: readonly Role[]): RepoSummary {
  return {
    roles: roles.filter(role => isRoleWithin(role, repo.name)).map(role => role.name),
    policies: PLACEHOLDER_POLICY_COUNT,
  }
}
