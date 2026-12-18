import type { HttpClient } from '../../api/httpClient.ts'
import type { Page, PageRequest } from '../../api/paging.ts'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { createRealmRole, listRolesMatching } from '../../api/tidecloak/roles.ts'
import { repoFromRole, repoRoleName, type Repo } from './repo.ts'

// Repositories in TideCloak, as realm roles (see repo.ts). Screens call these, never the role API directly.
// `admin` is the client from useTideCloakAdmin().

/**
 * Repositories whose name starts with `query` (case-insensitive); an empty query lists them all.
 *
 * TideCloak's role search matches anywhere in a role's name or description, and returns each repo's roles
 * within it (repo:<name>:developer, ...) alongside the repo's own role. So this fetches every role matching
 * "repo:<query>", keeps the repositories, and pages those here: every page comes back full.
 */
export async function searchRepos(admin: HttpClient, query: string, { first, max, signal }: PageRequest): Promise<Page<Repo>> {
  const prefix = query.toLowerCase()
  const repos = (await listRolesMatching(admin, repoRoleName(query), signal))
    .map(role => repoFromRole(role.name))
    .filter((repo): repo is Repo => repo !== null && repo.name.toLowerCase().startsWith(prefix))
  return { items: repos.slice(first, first + max), hasMore: repos.length > first + max }
}

/** Creates the repository's realm role. With governance on, it exists only once the change is approved. */
export function createRepo(admin: HttpClient, name: string): Promise<WriteOutcome> {
  return createRealmRole(admin, { name: repoRoleName(name), description: `Git repository ${name}` })
}
