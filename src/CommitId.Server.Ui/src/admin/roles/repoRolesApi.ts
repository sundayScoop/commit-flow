import { HttpError, type HttpClient } from '../../api/httpClient.ts'
import type { Page, PageRequest } from '../../api/paging.ts'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { createRealmRole, listRolesMatching } from '../../api/tidecloak/roles.ts'
import { defaultPolicyFor } from '../policies/defaultPolicies.ts'
import { createPolicy, RequesterTakenError } from '../policies/policiesApi.ts'
import type { NewPolicy, Policy } from '../policies/policy.ts'
import { REPO_ROLE_PREFIX, repoRoleFromRealmRole, repoRoleRealmName, type RepoRole } from '../repos/repo.ts'

// The roles within a repository (developer, qa, ...): realm roles named repo:<repo>:<role> (see repos/repo.ts).
// Screens call these, never the role API directly. `admin` is the client from useTideCloakAdmin().

/**
 * How creating one role went. 'exists': there is a role by that name already, so nothing was done.
 * `defaultPolicy`: for a role that comes with a policy (policies/defaultPolicies.ts), how adding that went.
 */
export type CreateRoleResult =
  | { role: string; outcome: WriteOutcome; defaultPolicy?: DefaultPolicyResult }
  | { role: string; outcome: 'exists' }
  | { role: string; outcome: 'failed'; error: unknown }

/** How adding a role's default policy went. 'exists': the role requests through a policy already, which stays. */
export type DefaultPolicyResult =
  | { outcome: 'added' | 'exists'; policy: Policy }
  | { outcome: 'failed'; error: unknown }

/**
 * The repo's roles whose name starts with `query` (case-insensitive); an empty query lists them all.
 * Fetches every match and pages here, as TideCloak's search also matches descriptions and other repos' roles.
 */
export async function searchRepoRoles(
  admin: HttpClient,
  repoName: string,
  query: string,
  { first, max, signal }: PageRequest,
): Promise<Page<RepoRole>> {
  const prefix = query.toLowerCase()
  const roles = (await listRolesMatching(admin, repoRoleRealmName(repoName, query), signal))
    .map(role => repoRoleFromRealmRole(role.name))
    .filter((role): role is RepoRole => role !== null && role.repoName === repoName && role.name.toLowerCase().startsWith(prefix))
  return { items: roles.slice(first, first + max), hasMore: roles.length > first + max }
}

/**
 * The distinct role names across every repo's roles (developer, qa, ...), whose name starts with `query`
 * (case-insensitive); an empty query lists them all. Policies are repo-agnostic, and a policy's steps pick a role
 * by name (policies/create/CreatePolicyPage.tsx).
 *
 * TideCloak can search realm roles by name, but a repo role hides its role behind repo:<repo>:, so this fetches
 * every repo role and reduces them here, as searchRepoUsers does.
 */
export async function searchRepoRoleNames(
  admin: HttpClient,
  query: string,
  { first, max, signal }: PageRequest,
): Promise<Page<string>> {
  const realmRoles = await listRolesMatching(admin, REPO_ROLE_PREFIX, signal)
  const names = new Set<string>()
  for (const realmRole of realmRoles) {
    const role = repoRoleFromRealmRole(realmRole.name)
    if (role) names.add(role.name)
  }
  const matches = [...names]
    .filter(name => name.toLowerCase().startsWith(query.toLowerCase()))
    .sort((a, b) => a.localeCompare(b))
  return { items: matches.slice(first, first + max), hasMore: matches.length > first + max }
}

/**
 * Creates these roles in the repo, one after another, and says how each went: one failing doesn't stop the
 * rest. With governance on, each is a change request and exists only once approved. Names must be valid (see
 * validateRepoRoleName).
 *
 * A new role that comes with a policy gets it too, even one waiting for approval: the policy is then ready when the
 * role is approved. A role that existed already is left as it is.
 */
export async function createRepoRoles(admin: HttpClient, repoName: string, roles: readonly string[]): Promise<CreateRoleResult[]> {
  const results: CreateRoleResult[] = []
  for (const role of roles) {
    try {
      const outcome = await createRealmRole(admin, {
        name: repoRoleRealmName(repoName, role),
        description: `${role} in Git repository ${repoName}`,
      })
      const policy = defaultPolicyFor(role)
      results.push(policy ? { role, outcome, defaultPolicy: await addDefaultPolicy(policy) } : { role, outcome })
    } catch (error) {
      results.push(error instanceof HttpError && error.status === 409 ? { role, outcome: 'exists' } : { role, outcome: 'failed', error })
    }
  }
  return results
}

async function addDefaultPolicy(policy: NewPolicy): Promise<DefaultPolicyResult> {
  try {
    return { outcome: 'added', policy: await createPolicy(policy) }
  } catch (error) {
    return error instanceof RequesterTakenError ? { outcome: 'exists', policy: error.policy } : { outcome: 'failed', error }
  }
}
