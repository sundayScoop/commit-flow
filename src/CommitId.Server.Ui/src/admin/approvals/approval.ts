// Which change requests the Approvals page shows, independent of any screen. No React and no network in here.
//
// Two kinds, and nothing else waiting in TideCloak (other roles, clients, realm settings, ...):
// - role: the app's realm roles (roles within repositories, and global roles: see roles/role.ts) being
//   created or changed, and users being given or losing one;
// - user-account: a user account being created or deleted.
//
// TideCloak can't filter its list that way (it filters by status only), so the page fetches every pending
// request and keeps these. How a request's `rows` spell out the change isn't documented; what's been seen is
// database rows (a new role's ID, NAME, REALM_ID, ...) with the full representation as JSON in REP_JSON. So
// this looks through all of it: for one of the app's roles that exists, by name or by id; for a new one's name and its
// description, which carries its GUID; and for a user's fields by name, ignoring case and underscores (USERNAME,
// username, FIRST_NAME, ...).

import type { ChangeRequest } from '../../api/tidecloak/changeRequests.ts'
import type { RealmRole } from '../../api/tidecloak/roles.ts'
import type { TideCloakUser } from '../../api/tidecloak/users.ts'
import {
  distinctScopes,
  existingRoleFrom,
  readStoredDescription,
  roleFromRealmRole,
  roleKeyOf,
  type ExistingRole,
  type RoleKey,
  type RoleScope,
} from '../roles/role.ts'
import { unpackJson } from './unpackJson.ts'

/** A change request the Approvals page shows. */
export type Approval = RoleApproval | UserAccountApproval

/** A change to the app's roles: one created or changed, or a user given or losing one. */
export type RoleApproval = {
  kind: 'role'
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
  /** The role's GUID: from the description the request writes, or of the realm role it changes. */
  guid: string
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
 * The app's roles that exist, for reading requests that refer to them: by their realm role's id and by its name, as a
 * request may use either; and their GUIDs.
 */
export type KnownRoles = {
  byIdOrName: ReadonlyMap<string, ExistingRole>
  guids: ReadonlySet<string>
}

/** The app's roles among these realm roles; any other is left out. */
export function knownRoles(realmRoles: readonly RealmRole[]): KnownRoles {
  const byIdOrName = new Map<string, ExistingRole>()
  for (const realmRole of realmRoles) {
    const role = existingRoleFrom(realmRole)
    if (role) byIdOrName.set(realmRole.id, role).set(realmRole.name, role)
  }
  return { byIdOrName, guids: new Set([...byIdOrName.values()].map(role => role.guid)) }
}

// Realm roles themselves, and users' role mappings. Changes to anything else aren't this page's.
const ROLE_ENTITY_TYPES: ReadonlySet<string> = new Set(['ROLE', 'USER'])

// Creating and deleting user accounts. DELETE_USER is a guess at the name, by analogy with CREATE_USER.
const USER_ACCOUNT_ACTIONS: ReadonlySet<string> = new Set(['CREATE_USER', 'DELETE_USER'])

/** The request as the page shows it, or null when the page leaves it out. */
export function toApproval(changeRequest: ChangeRequest, known: KnownRoles): Approval | null {
  if (USER_ACCOUNT_ACTIONS.has(changeRequest.actionType)) {
    return { kind: 'user-account', changeRequest, details: userDetailsIn(unpackJson(changeRequest.rows)) }
  }
  return toRoleApproval(changeRequest, known)
}

/** Is this a change to an existing user's repo access (as opposed to a role, or a user account)? */
export function isUserChange(approval: Approval): approval is RoleApproval {
  return approval.kind === 'role' && approval.changeRequest.entityType === 'USER'
}

/**
 * Is this about a user who exists already, worth looking up by entityId: one whose repo access changes, or whose
 * account is being deleted. A user being created has no account to look up yet.
 */
export function isAboutExistingUser(approval: Approval): boolean {
  if (approval.kind === 'role') return isUserChange(approval)
  return approval.changeRequest.actionType !== 'CREATE_USER'
}

/** The repositories these requests touch together, each once, in reading order. A user account touches none. */
export function scopesOf(approvals: readonly Approval[]): RoleScope[] {
  return distinctScopes(approvals.flatMap(approval => (approval.kind === 'role' ? approval.scopes : [])))
}

/** "First Last (username)", or whatever part of that is known. */
export function userDetailsLabel({ username, email, firstName, lastName }: UserDetails): string | undefined {
  const name = [firstName, lastName].filter(Boolean).join(' ')
  const handle = username ?? email
  if (name && handle) return `${name} (${handle})`
  return name || handle
}

function toRoleApproval(changeRequest: ChangeRequest, known: KnownRoles): RoleApproval | null {
  if (!ROLE_ENTITY_TYPES.has(changeRequest.entityType)) return null

  // Everything the request names: its entity's id, and every string in its rows.
  const values = [changeRequest.entityId ?? '', ...stringsIn(unpackJson(changeRequest.rows))]
  // The app's roles it names: ones that exist, by id or by name, or the one it creates.
  const existing = values.map(value => known.byIdOrName.get(value)).filter(role => role !== undefined)
  const created = existing.length === 0 && changeRequest.entityType === 'ROLE' ? newRoleIn(values) : null
  const roles = created ? [created] : existing
  if (roles.length === 0) return null

  return {
    kind: 'role',
    changeRequest,
    scopes: distinctScopes(roles.map(role => role.scope)),
    roleChange: changeRequest.entityType === 'ROLE' ? roleChange(changeRequest.actionType, roles[0], known) : null,
  }
}

// The role a request creates: its realm role's name, and its description, with the GUID at its end, are both among
// the request's strings. Null when either is missing, as it's then not one of the app's roles.
function newRoleIn(values: readonly string[]): ExistingRole | null {
  const role = values.map(roleFromRealmRole).find(found => found !== null)
  const stored = values.map(readStoredDescription).find(found => found !== null)
  return role && stored ? { ...role, ...stored } : null
}

// What a request on a role's realm role does to the role. Its action is read from the action type's first word:
// CREATE_ROLE has been seen; DELETE_ROLE is a guess at the name, by analogy.
function roleChange(actionType: string, role: ExistingRole, known: KnownRoles): RoleChange {
  return {
    action: actionType.startsWith('CREATE') ? 'create' : actionType.startsWith('DELETE') ? 'delete' : 'other',
    role: roleKeyOf(role),
    guid: role.guid,
    roleExists: known.guids.has(role.guid),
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
