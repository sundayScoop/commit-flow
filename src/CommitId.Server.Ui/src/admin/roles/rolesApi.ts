import { HttpError, type HttpClient } from '../../api/httpClient.ts'
import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { createRealmRole, deleteRealmRole, listRolesMatching, type RealmRole } from '../../api/tidecloak/roles.ts'
import { defaultPolicyFor } from '../policies/defaultPolicies.ts'
import { createPolicy, RequestTakenError } from '../policies/policiesApi.ts'
import type { NewPolicy, Policy } from '../policies/policy.ts'
import { REPO_ROLE_PREFIX } from '../repos/repo.ts'
import {
  automaticRoleDescription,
  compareRoles,
  groupRoles,
  guidOf,
  isRoleWithin,
  readStoredDescription,
  repoNamesIn,
  roleFromRealmRole,
  roleIn,
  roleRealmName,
  rolesIn,
  ROLE_NAME_SEPARATOR,
  storedDescription,
  type ExistingRole,
  type NewRoles,
  type Role,
  type RoleGroup,
  type RoleKey,
  type RoleScope,
} from './role.ts'

// Roles, within a repository or global (see role.ts). Screens call these, never the role API directly. `admin` is
// the client from useTideCloakAdmin().

/**
 * How creating or deleting one role's realm role went. 'exists': creating found one by that name already, so
 * nothing was done. Never thrown: every outcome, failures included, comes back as one of these.
 */
export type RoleWrite = { role: Role; action: 'create' | 'delete' } & (
  | { outcome: WriteOutcome }
  | { outcome: 'exists' }
  | { outcome: 'failed'; error: unknown }
)

/**
 * How creating roles went: each one, in the order asked; and for a name that comes with a policy
 * (policies/defaultPolicies.ts), how adding that went.
 */
export type CreateRolesResult = {
  writes: RoleWrite[]
  defaultPolicy?: DefaultPolicyResult
}

/** How adding a role's default policy went. 'exists': the role requests through a policy already, which stays. */
export type DefaultPolicyResult =
  | { outcome: 'added' | 'exists'; policy: Policy }
  | { outcome: 'failed'; error: unknown }

/**
 * Every realm role this app owns: repositories' own roles ("repo:<repo>"), the roles within them
 * ("repo::<repo>::<role>"), and global roles ("g-repo::<role>"). Each comes with its TideCloak id; read what it is
 * with roleFromRealmRole or scopeOfRealmRole (role.ts).
 *
 * One search finds them all: TideCloak matches `search` anywhere in a name, and "repo:" is in every one of these
 * ("g-repo::" has it too). Searching for "g-repo::" as well would list each global role twice.
 */
export function listAppRealmRoles(admin: HttpClient, signal?: AbortSignal): Promise<RealmRole[]> {
  return listRolesMatching(admin, REPO_ROLE_PREFIX, signal)
}

/**
 * The roles within a repo (developer, qa, ...; not the global ones) whose name starts with `query`
 * (case-insensitive), in reading order (compareRoles); an empty query lists them all. Each is a group of its one realm
 * role in this repo (groupRoles), as the Roles page lists roles. Fetches every match and pages here, as TideCloak's
 * search also matches descriptions and other repos' roles.
 */
export async function searchRepoRoles(
  admin: HttpClient,
  repoName: string,
  query: string,
  page: PageRequest,
): Promise<Page<RoleGroup>> {
  return pageOf(await repoRolesStartingWith(admin, repoName, query, page.signal), page)
}

/** Every role within a repo (not the global ones), in reading order: what searchRepoRoles lists for an empty query. */
export function listRepoRoles(admin: HttpClient, repoName: string, signal?: AbortSignal): Promise<RoleGroup[]> {
  return repoRolesStartingWith(admin, repoName, '', signal)
}

// The roles within a repo whose name starts with `query` (case-insensitive), as groups (see searchRepoRoles).
async function repoRolesStartingWith(
  admin: HttpClient,
  repoName: string,
  query: string,
  signal?: AbortSignal,
): Promise<RoleGroup[]> {
  const prefix = query.toLowerCase()
  const roles = rolesIn(await listRolesMatching(admin, roleRealmName(query, { kind: 'repo', repoName }), signal))
    .filter(role => isRoleWithin(role, repoName) && role.name.toLowerCase().startsWith(prefix))
  return groupRoles(roles)
}

/**
 * Every role, within repos or global, as one group of all its realm roles (groupRoles): developer in repos c and d is
 * one. Those whose name, or the name of a repo they're in, starts with `query` (case-insensitive), in reading order;
 * an empty query lists them all. Given `repoName`, only the roles within that repo, not the global ones. For the
 * Roles page (RolesPage.tsx).
 */
export async function searchRoleGroups(
  admin: HttpClient,
  query: string,
  page: PageRequest,
  repoName: string | null = null,
): Promise<Page<RoleGroup>> {
  const prefix = query.toLowerCase()
  const groups = groupRoles(await listAppRoles(admin, page.signal)).filter(
    ({ name, scopes }) =>
      startsWithQuery(name, scopes, prefix) && (repoName === null || repoNamesIn(scopes).includes(repoName)),
  )
  return pageOf(groups, page)
}

/**
 * Every realm role within any repo or global, each on its own, whose name or repo starts with `query`
 * (case-insensitive), in reading order (compareRoles); an empty query lists them all. For picking a role to give
 * someone (users/ManageRolesButton.tsx): a user is given a role in one repo at a time.
 */
export async function searchRoles(admin: HttpClient, query: string, page: PageRequest): Promise<Page<Role>> {
  const prefix = query.toLowerCase()
  const roles = await listAppRoles(admin, page.signal)
  return pageOf(roles.filter(role => startsWithQuery(role.name, [role.scope], prefix)), page)
}

// Every role within a repo or global, in reading order.
async function listAppRoles(admin: HttpClient, signal?: AbortSignal): Promise<Role[]> {
  return rolesIn(await listAppRealmRoles(admin, signal))
}

// Does the role's name, or the name of a repo it's in, start with `prefix` (lower case)?
function startsWithQuery(name: string, scopes: readonly RoleScope[], prefix: string): boolean {
  return [name, ...repoNamesIn(scopes)].some(each => each.toLowerCase().startsWith(prefix))
}

/**
 * The distinct names of every role, within any repo or global (developer, qa, ...), that start with `query`
 * (case-insensitive); an empty query lists them all. Policies are repo-agnostic, and a policy's steps pick a role
 * by name (policies/create/CreatePolicyPage.tsx).
 *
 * TideCloak can search realm roles by name, but a role's name sits behind repo::<repo>:: or g-repo::, so this fetches
 * every role and reduces them here.
 */
export async function searchRoleNames(admin: HttpClient, query: string, page: PageRequest): Promise<Page<string>> {
  const names = new Set((await listAppRoles(admin, page.signal)).map(role => role.name))
  const matches = [...names]
    .filter(name => name.toLowerCase().startsWith(query.toLowerCase()))
    .sort((a, b) => a.localeCompare(b))
  return pageOf(matches, page)
}

/**
 * Creates a role of one name in each place asked (a repo, or global), each described as given, or with its automatic
 * description when that's empty (automaticRoleDescription), then the role's GUID (see role.ts). Each is its own
 * request: with governance on, its own change request, existing only once approved. One failing doesn't stop the
 * others. The name must be valid (see validateRoleName). A role that existed already is left as it is.
 *
 * The GUID is the role's own if it exists already, e.g. in other repositories, so it stays one role across them: one
 * search before creating. Otherwise it's a new one.
 *
 * A name that comes with a policy gets it once, as policies are repo-agnostic: if any of its roles was created, or
 * is waiting for approval, so the policy is ready when the role is approved.
 */
export async function createRoles(admin: HttpClient, { name, description, scopes }: NewRoles): Promise<CreateRolesResult> {
  const kind = scopes.every(scope => scope.kind === 'repo') ? 'repo' : 'global'
  const guid = guidOf(await getRole(admin, { name, kind })) ?? crypto.randomUUID()
  const writes = await Promise.all(scopes.map(scope => createRole(admin, { name, description, guid }, scope)))
  const policy = defaultPolicyFor(name)
  const anyMade = writes.some(({ outcome }) => outcome === 'applied' || outcome === 'pending-approval')
  return policy && anyMade ? { writes, defaultPolicy: await addDefaultPolicy(policy) } : { writes }
}

/**
 * The realm roles behind a role (see RoleKey), in reading order: one per repository that has it, or the global one.
 * None if it doesn't exist. One search finds them: each one's name ends "::<name>". Each comes with its description
 * and the role's GUID, read apart (readStoredDescription).
 */
export async function getRole(admin: HttpClient, { name, kind }: RoleKey, signal?: AbortSignal): Promise<ExistingRole[]> {
  return (await listRolesMatching(admin, ROLE_NAME_SEPARATOR + name, signal))
    .flatMap(realmRole => {
      const role = roleFromRealmRole(realmRole.name)
      return role?.name === name && role.scope.kind === kind
        ? [{ ...role, ...readStoredDescription(realmRole.description ?? '') }]
        : []
    })
    .sort(compareRoles)
}

/** A role's realm roles to create and delete (changeRoleRepos), with what the created ones are made with. */
export type RoleRepoChanges = {
  name: string
  /** The description written for the role, or '' for each realm role's automatic one. */
  description: string
  /** The role's GUID (guidOf), for the created ones too; null if it has none, which gives them a new one. */
  guid: string | null
  /** The repositories to create its realm role in. */
  add: readonly string[]
  /** Its realm roles to delete. */
  remove: readonly Role[]
}

/**
 * Puts a role in more repositories and takes it out of others: creates its realm role in each repository in `add`,
 * described as given (or automatically, when that's empty) and with the role's GUID, and deletes each of `remove`
 * (whoever holds one loses it). Each is its own request, all at once; one failing doesn't stop the others. No
 * default policy: the role has its policy already, if its name comes with one.
 */
export function changeRoleRepos(admin: HttpClient, { name, description, guid, add, remove }: RoleRepoChanges): Promise<RoleWrite[]> {
  const made = { name, description, guid: guid ?? crypto.randomUUID() }
  return Promise.all([
    ...add.map(repoName => createRole(admin, made, { kind: 'repo', repoName })),
    ...remove.map(role => deleteRole(admin, role)),
  ])
}

/** Deletes these roles' realm roles (whoever holds one loses it), all at once; one failing doesn't stop the others. */
export function deleteRoles(admin: HttpClient, roles: readonly Role[]): Promise<RoleWrite[]> {
  return Promise.all(roles.map(role => deleteRole(admin, role)))
}

// What each of a role's realm roles is made with: the description written for the role ('' for each one's
// automatic description), and the role's GUID.
type RoleToMake = { name: string; description: string; guid: string }

async function createRole(admin: HttpClient, { name, description, guid }: RoleToMake, scope: RoleScope): Promise<RoleWrite> {
  const role = roleIn(name, scope)
  try {
    const outcome = await createRealmRole(admin, {
      name: role.realmRoleName,
      description: storedDescription(description || automaticRoleDescription(name, scope), guid),
    })
    return { role, action: 'create', outcome }
  } catch (error) {
    const exists = error instanceof HttpError && error.status === 409
    return exists ? { role, action: 'create', outcome: 'exists' } : { role, action: 'create', outcome: 'failed', error }
  }
}

async function deleteRole(admin: HttpClient, role: Role): Promise<RoleWrite> {
  try {
    return { role, action: 'delete', outcome: await deleteRealmRole(admin, role.realmRoleName) }
  } catch (error) {
    return { role, action: 'delete', outcome: 'failed', error }
  }
}

async function addDefaultPolicy(policy: NewPolicy): Promise<DefaultPolicyResult> {
  try {
    return { outcome: 'added', policy: await createPolicy(policy) }
  } catch (error) {
    return error instanceof RequestTakenError ? { outcome: 'exists', policy: error.policy } : { outcome: 'failed', error }
  }
}
