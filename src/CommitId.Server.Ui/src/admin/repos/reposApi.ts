import { getRepos, type Repo } from '../../api/commitid/repos.ts'
import type { HttpClient } from '../../api/httpClient.ts'
import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import { isRoleWithin, rolesIn } from '../roles/role.ts'
import { listAppRealmRoles } from '../roles/rolesApi.ts'

// Repositories in CommitId.Server's database, searched and paged here, as the server returns them all. `server` is the
// client from useHttpClient(''), and `admin` the one from useTideCloakAdmin(). Adding one: addRepo in
// api/commitid/repos.ts.

/** Repositories whose name starts with `query` (case-insensitive), by name; an empty query lists them all. */
export async function searchRepos(server: HttpClient, query: string, page: PageRequest): Promise<Page<Repo>> {
  return pageOf(startingWith(await listRepos(server, page.signal), query), page)
}

/** Every repository, by name: for picking one, e.g. the Roles page's repo filter. */
export async function listRepos(server: HttpClient, signal?: AbortSignal): Promise<Repo[]> {
  return (await getRepos(server, signal)).sort((a, b) => a.name.localeCompare(b.name))
}

/** A repo, with the names of the roles within it, e.g. ['developer', 'qa']: not the global ones, which every repo has. */
export type RepoWithRoles = Repo & { roles: readonly string[] }

/** The repos searchRepos finds, each with its roles, which come from TideCloak, in reading order. */
export async function searchReposWithRoles(
  server: HttpClient,
  admin: HttpClient,
  query: string,
  page: PageRequest,
): Promise<Page<RepoWithRoles>> {
  const [repos, realmRoles] = await Promise.all([
    searchRepos(server, query, page),
    listAppRealmRoles(admin, page.signal),
  ])
  const roles = rolesIn(realmRoles)
  return {
    ...repos,
    items: repos.items.map(repo => ({
      ...repo,
      roles: roles.filter(role => isRoleWithin(role, repo.name)).map(role => role.name),
    })),
  }
}

function startingWith(repos: readonly Repo[], query: string): Repo[] {
  const prefix = query.toLowerCase()
  return repos.filter(repo => repo.name.toLowerCase().startsWith(prefix))
}
