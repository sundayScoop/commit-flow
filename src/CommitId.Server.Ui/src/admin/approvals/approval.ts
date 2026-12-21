// Which change requests the Approvals page shows, independent of any screen. No React and no network in here.
//
// Two kinds, and nothing else waiting in TideCloak (other roles, clients, realm settings, ...):
// - repo: the app's realm roles (repositories, the roles within them, and global roles: see roles/role.ts) being
//   created or changed, and users being given or losing one;
// - user-account: a user account being created or deleted.
//
// TideCloak can't filter its list that way (it filters by status only), so the page fetches every pending
// request and keeps these. How a request's `rows` spell out the change isn't documented; what's been seen is
// database rows (a new role's ID, NAME, REALM_ID, ...) with the full representation as JSON in REP_JSON. So
// this looks through all of it: for a repo or global role by name, or by id for requests that refer to existing
// roles by id; and for a user's fields by name, ignoring case and underscores (USERNAME, username, FIRST_NAME, ...).

import type { ChangeRequest } from '../../api/tidecloak/changeRequests.ts'
import type { RealmRole } from '../../api/tidecloak/roles.ts'
import type { TideCloakUser } from '../../api/tidecloak/users.ts'
import {
  distinctScopes,
  readStoredDescription,
  roleFromRealmRole,
  roleKeyOf,
  scopeOfRealmRole,
  type RoleKey,
  type RoleScope,
} from '../roles/role.ts'
import { unpackJson } from './unpackJson.ts'

/** A change request the Approvals page shows. */
export type Approval = RepoApproval | UserAccountApproval

/** A change to repositories: a repo or global role created or changed, or a user given or losing one. */
export type RepoApproval = {
  kind: 'repo'
  changeRequest: ChangeRequest
  /** The repositories it touches, each once, in reading order: a repository, or every one for a global role. */
  scopes: RoleScope[]
  /** For a change to a user (granting or removing repo access): who, when they could be looked up. */
  user?: TideCloakUser
  /** For a change to one of the app's roles itself (developer in a repo, say): what it does to the role. */
  roleChange: RoleChange | null
}

/**
 * What a request does to one of the app's roles (see roles/role.ts): puts it in a repository (creates one of its
 * realm roles) or takes it out of one (deletes one).
 */
export type RoleChange = {
  /** 'other' for anything else TideCloak may file on a role, e.g. an update. */
  action: 'create' | 'delete' | 'other'
  role: RoleKey
  /** The role's GUID: from the description the request writes, or of the realm role it changes. Null if none. */
  guid: string | null
  /** The role is in some repository already, so adding it to more is editing it rather than creating it. */
  roleExists: boolean
}

/** A user account being created or deleted. */
export type UserAccountApproval = {
  kind: 'user-account'
  changeRequest: ChangeRequest
  /** What the request itself says about the user: all there is for a new one, who doesn't exist until approved. */
  details: UserDetails
  /** The user, for one who exists already (e.g. being deleted), when they could be looked up. */
  user?: TideCloakUser
}

export type UserDetails = {
  username?: string
  email?: string
  firstName?: string
  lastName?: string
}

/**
 * The app's realm roles as they are now, for reading requests that refer to them: by id, as a request may name a
 * role by id; and the GUIDs their descriptions carry, i.e. the roles that exist.
 */
export type KnownRoles = {
  byId: ReadonlyMap<string, RealmRole>
  guids: ReadonlySet<string>
}

export function knownRoles(roles: readonly RealmRole[]): KnownRoles {
  return {
    byId: new Map(roles.map(role => [role.id, role])),
    guids: new Set(roles.flatMap(role => readStoredDescription(role.description ?? '').guid ?? [])),
  }
}

// Realm roles themselves, and users' role mappings. Repo changes on anything else aren't this page's.
const REPO_ENTITY_TYPES: ReadonlySet<string> = new Set(['ROLE', 'USER'])

// Creating and deleting user accounts. DELETE_USER is a guess at the name, by analogy with CREATE_USER.
const USER_ACCOUNT_ACTIONS: ReadonlySet<string> = new Set(['CREATE_USER', 'DELETE_USER'])

/** The request as the page shows it, or null when the page leaves it out. */
export function toApproval(changeRequest: ChangeRequest, known: KnownRoles): Approval | null {
  if (USER_ACCOUNT_ACTIONS.has(changeRequest.actionType)) {
    return { kind: 'user-account', changeRequest, details: userDetailsIn(unpackJson(changeRequest.rows)) }
  }
  return toRepoApproval(changeRequest, known)
}

/** Is this a change to an existing user's repo access (as opposed to a repo role, or a user account)? */
export function isUserChange(approval: Approval): approval is RepoApproval {
  return approval.kind === 'repo' && approval.changeRequest.entityType === 'USER'
}

/**
 * Is this about a user who exists already, worth looking up by entityId: one whose repo access changes, or whose
 * account is being deleted. A user being created has no account to look up yet.
 */
export function isAboutExistingUser(approval: Approval): boolean {
  if (approval.kind === 'repo') return isUserChange(approval)
  return approval.changeRequest.actionType !== 'CREATE_USER'
}

/** The repositories these requests touch together, each once, in reading order. A user account touches none. */
export function scopesOf(approvals: readonly Approval[]): RoleScope[] {
  return distinctScopes(approvals.flatMap(approval => (approval.kind === 'repo' ? approval.scopes : [])))
}

/** "First Last (username)", or whatever part of that is known. */
export function userDetailsLabel({ username, email, firstName, lastName }: UserDetails): string | undefined {
  const name = [firstName, lastName].filter(Boolean).join(' ')
  const handle = username ?? email
  if (name && handle) return `${name} (${handle})`
  return name || handle
}

function toRepoApproval(changeRequest: ChangeRequest, known: KnownRoles): RepoApproval | null {
  if (!REPO_ENTITY_TYPES.has(changeRequest.entityType)) return null

  // Everything the request names: its entity's id, and every string in its rows.
  const values = [changeRequest.entityId ?? '', ...stringsIn(unpackJson(changeRequest.rows))]
  // Every role the request names, by name or by id, and the repos each is about: a repo's own role and the roles
  // within it are about that repo, and a global role (g-repo::developer) about every repo.
  const scopes = values
    .map(value => scopeOfRealmRole(known.byId.get(value)?.name ?? value))
    .filter(scope => scope !== null)
  if (scopes.length === 0) return null

  const roleChange = changeRequest.entityType === 'ROLE' ? roleChangeIn(changeRequest.actionType, values, known) : null
  return { kind: 'repo', changeRequest, scopes: distinctScopes(scopes), roleChange }
}

// What a request on a realm role does to one of the app's roles; null when the realm role isn't one of theirs
// (e.g. a repository's own, "repo:<repo>"). Its action is read from the action type's first word: CREATE_ROLE has
// been seen; DELETE_ROLE is a guess at the name, by analogy.
function roleChangeIn(actionType: string, values: string[], known: KnownRoles): RoleChange | null {
  // The realm role: one that exists and that the request names by id (one being deleted, say), or the one it
  // names (one being created).
  const existing = values.map(value => known.byId.get(value)).find(role => role !== undefined)
  const realmRoleName = existing?.name ?? values.find(value => roleFromRealmRole(value) !== null)
  const role = realmRoleName === undefined ? null : roleFromRealmRole(realmRoleName)
  if (!role) return null

  // A new realm role's description, with the GUID at its end, is in the request; an existing one's is known.
  const guid = values.map(value => readStoredDescription(value).guid).find((found): found is string => found !== null)
    ?? readStoredDescription(existing?.description ?? '').guid
  const action = actionType.startsWith('CREATE') ? 'create' : actionType.startsWith('DELETE') ? 'delete' : 'other'
  return {
    action,
    role: roleKeyOf(role),
    guid,
    roleExists: existing !== undefined || (guid !== null && known.guids.has(guid)),
  }
}

function userDetailsIn(rows: unknown): UserDetails {
  return {
    username: fieldIn(rows, 'username'),
    email: fieldIn(rows, 'email'),
    firstName: fieldIn(rows, 'firstname'),
    lastName: fieldIn(rows, 'lastname'),
  }
}

// The first non-empty string under a key called `name` anywhere inside `value`, comparing keys without case or
// underscores (so 'firstname' finds FIRST_NAME and firstName).
function fieldIn(value: unknown, name: string): string | undefined {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = fieldIn(item, name)
      if (found) return found
    }
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (typeof item === 'string' && item && key.toLowerCase().replaceAll('_', '') === name) return item
    }
    for (const item of Object.values(value)) {
      const found = fieldIn(item, name)
      if (found) return found
    }
  }
  return undefined
}

// Every string anywhere inside `value`.
function stringsIn(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(value)
  } else if (Array.isArray(value)) {
    for (const item of value) stringsIn(item, out)
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) stringsIn(item, out)
  }
  return out
}
