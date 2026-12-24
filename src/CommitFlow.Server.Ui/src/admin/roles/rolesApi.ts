import { HttpError, type HttpClient } from '../../api/httpClient.ts'
import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { createRealmRole, deleteRealmRole, listRolesMatching, type RealmRole } from '../../api/tidecloak/roles.ts'
import { defaultTriggerFlowFor } from '../trigger-flows/defaultTriggerFlows.ts'
import { createTriggerFlow } from '../trigger-flows/triggerFlowsApi.ts'
import {
  automaticRoleDescription,
  groupRoles,
  isRoleWithin,
  roleIn,
  rolesActingIn,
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

// Finding, creating and deleting roles. Screens call these, never the realm role API directly. Roles are in TideCloak
// (`admin`); the default trigger flows some are created with are in CommitFlow.Server (`server`).

/** How creating or deleting one realm role went. Failures are returned, never thrown. */
export type RoleWrite = { role: Role; action: 'create' | 'delete'; defaultTriggerFlow?: DefaultTriggerFlowResult } & (
  | { outcome: WriteOutcome }
  | { outcome: 'exists' }
  | { outcome: 'failed'; error: unknown }
)

/** How adding a role's default trigger flow went. */
export type DefaultTriggerFlowResult = { outcome: 'added' } | { outcome: 'failed'; error: unknown }

/**
 * Every realm role that could be one of the app's. "repo::" is in the global names too, so one search finds both
 * kinds.
 */
export function listAppRealmRoles(admin: HttpClient, signal?: AbortSignal): Promise<RealmRole[]> {
  return listRolesMatching(admin, 'repo::', signal)
}

/** Searches a repo's own roles, by the start of their name. Paged here, as TideCloak's search matches too much. */
export async function searchRepoRoles(
  admin: HttpClient,
  repoName: string,
  query: string,
  page: PageRequest,
): Promise<Page<RoleGroup>> {
  return pageOf(groupRoles(await repoRolesStartingWith(admin, repoName, query, page.signal)), page)
}

/** searchRoles for a repo's own roles only, by the start of their name. */
export async function searchRolesWithin(
  admin: HttpClient,
  repoName: string,
  query: string,
  page: PageRequest,
): Promise<Page<Role>> {
  return pageOf(await repoRolesStartingWith(admin, repoName, query, page.signal), page)
}

/** Every role a repo has of its own. */
export async function listRepoRoles(admin: HttpClient, repoName: string, signal?: AbortSignal): Promise<RoleGroup[]> {
  return groupRoles(await repoRolesStartingWith(admin, repoName, '', signal))
}

// A repo's own roles whose name starts with `query`.
async function repoRolesStartingWith(
  admin: HttpClient,
  repoName: string,
  query: string,
  signal?: AbortSignal,
): Promise<Role[]> {
  const prefix = query.toLowerCase()
  return rolesIn(await listRolesMatching(admin, roleRealmName(query, { kind: 'repo', repoName }), signal))
    .filter(role => isRoleWithin(role, repoName) && role.name.toLowerCase().startsWith(prefix))
}

/** Searches every role, one entry per place it applies, by the start of its name or its repo's. */
export async function searchRoles(admin: HttpClient, query: string, page: PageRequest): Promise<Page<Role>> {
  const prefix = query.toLowerCase()
  const matches = (await listAppRoles(admin, page.signal)).filter(({ name, scope }) =>
    name.toLowerCase().startsWith(prefix) ||
    (scope.kind === 'repo' && scope.repoName.toLowerCase().startsWith(prefix)),
  )
  return pageOf(matches, page)
}

// Every role within a repo or global, in reading order.
async function listAppRoles(admin: HttpClient, signal?: AbortSignal): Promise<Role[]> {
  return rolesIn(await listAppRealmRoles(admin, signal))
}

/** The roles that can act on a request made in `scope`, for a trigger flow's approvals. */
export async function listRolesActingIn(admin: HttpClient, scope: RoleScope, signal?: AbortSignal): Promise<Role[]> {
  return rolesActingIn(await listAppRoles(admin, signal), scope)
}

/**
 * Creates a role in each place asked, with its default trigger flow if it has one. A role that exists elsewhere keeps its
 * GUID. One failure doesn't stop the others.
 */
export async function createRoles(
  server: HttpClient,
  admin: HttpClient,
  { name, description, scopes }: NewRoles,
): Promise<RoleWrite[]> {
  const kind = scopes.every(scope => scope.kind === 'repo') ? 'repo' : 'global'
  const guid = (await getRole(admin, { name, kind }))[0]?.guid ?? crypto.randomUUID()
  return Promise.all(scopes.map(scope => createRole(server, admin, { name, description, guid }, scope)))
}

/** The realm roles behind a role; none if it doesn't exist. */
export async function getRole(admin: HttpClient, { name, kind }: RoleKey, signal?: AbortSignal): Promise<ExistingRole[]> {
  return rolesIn(await listRolesMatching(admin, ROLE_NAME_SEPARATOR + name, signal))
    .filter(role => role.name === name && role.scope.kind === kind)
}

/** What to change about where a role is. */
export type RoleRepoChanges = {
  name: string
  /** The description written for the role, or '' for each realm role's automatic one. */
  description: string
  /** The role's GUID, for the created ones too. */
  guid: string
  /** The repositories to create its realm role in. */
  add: readonly string[]
  /** Its realm roles to delete. */
  remove: readonly Role[]
}

/** Adds a role to some repositories and removes it from others. One failure doesn't stop the others. */
export function changeRoleRepos(
  server: HttpClient,
  admin: HttpClient,
  { name, description, guid, add, remove }: RoleRepoChanges,
): Promise<RoleWrite[]> {
  return Promise.all([
    ...add.map(repoName => createRole(server, admin, { name, description, guid }, { kind: 'repo', repoName })),
    ...remove.map(role => deleteRole(admin, role)),
  ])
}

/** Deletes these realm roles. One failure doesn't stop the others. */
export function deleteRoles(admin: HttpClient, roles: readonly Role[]): Promise<RoleWrite[]> {
  return Promise.all(roles.map(role => deleteRole(admin, role)))
}

// What each of a role's realm roles is made with.
type RoleToMake = { name: string; description: string; guid: string }

// Creates a role in one place. Its default trigger flow is added even if the role awaits approval, so it's ready in
// time.
async function createRole(
  server: HttpClient,
  admin: HttpClient,
  { name, description, guid }: RoleToMake,
  scope: RoleScope,
): Promise<RoleWrite> {
  const role = roleIn(name, scope)
  try {
    const outcome = await createRealmRole(admin, {
      name: role.realmRoleName,
      description: storedDescription(description || automaticRoleDescription(name, scope), guid),
    })
    return { role, action: 'create', outcome, defaultTriggerFlow: await addDefaultTriggerFlow(server, role) }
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

async function addDefaultTriggerFlow(server: HttpClient, role: Role): Promise<DefaultTriggerFlowResult | undefined> {
  const triggerFlow = defaultTriggerFlowFor(role)
  if (!triggerFlow) return undefined
  try {
    await createTriggerFlow(server, triggerFlow)
    return { outcome: 'added' }
  } catch (error) {
    return { outcome: 'failed', error }
  }
}
