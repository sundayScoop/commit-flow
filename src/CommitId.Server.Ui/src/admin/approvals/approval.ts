// Which change requests the Approvals page shows, and what each is about: the app's roles, user accounts, and
// trigger flows.
//
// TideCloak doesn't document how a request's `rows` describe the change, so this searches all of it for the names,
// ids and fields it knows.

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
export type Approval = RoleApproval | UserAccountApproval | TriggerFlowApproval

/** A change to the app's roles: one created or changed, or a user given or losing one. */
export type RoleApproval = {
  kind: 'role'
  changeRequest: ChangeRequest
  /** The places it touches. */
  scopes: RoleScope[]
  /** For a change to a user (granting or removing repo access): who, when they could be looked up. */
  user?: TideCloakUser
  /** What it does to the role itself, if it's a change to one. */
  roleChange: RoleChange | null
}

/** What a request does to a role: adds it to a place, or removes it from one. */
export type RoleChange = {
  /** 'other' for anything else TideCloak may file on a role, e.g. an update. */
  action: 'create' | 'delete' | 'other'
  role: RoleKey
  /** The role's GUID: from the description the request writes, or of the realm role it changes. */
  guid: string
  /** The role exists elsewhere already, so this edits it rather than creating it. */
  roleExists: boolean
}

/** A user account being created or deleted. */
export type UserAccountApproval = {
  kind: 'user-account'
  changeRequest: ChangeRequest
  /** What the request says about the user: all there is for a new one. */
  details: UserDetails
  /** The user, for one who exists already (e.g. being deleted), when they could be looked up. */
  user?: TideCloakUser
}

/** A trigger flow to be signed, so it can be used. */
export type TriggerFlowApproval = {
  kind: 'triggerFlow'
  changeRequest: ChangeRequest
  /** The trigger flow's id in the app. */
  triggerFlowId: number
}

export type UserDetails = {
  username?: string
  email?: string
  firstName?: string
  lastName?: string
}

/** The app's existing roles, looked up by id, name or GUID. */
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

// Creating and deleting user accounts. DELETE_USER is a guess at the name.
const USER_ACCOUNT_ACTIONS: ReadonlySet<string> = new Set(['CREATE_USER', 'DELETE_USER'])

// What TideCloak knows a trigger flow by. The server names them: TriggerFlowsController.Add,
// CommitIdPolicy.PublicIdentifierPrefix.
const TRIGGER_FLOW_IDENTIFIER = /^sundayScoop\/CommitIdPolicy\.ID:(\d+)$/

/** The request as the page shows it, or null when the page leaves it out. */
export function toApproval(changeRequest: ChangeRequest, known: KnownRoles): Approval | null {
  if (USER_ACCOUNT_ACTIONS.has(changeRequest.actionType)) {
    return { kind: 'user-account', changeRequest, details: userDetailsIn(unpackJson(changeRequest.rows)) }
  }
  return toRoleApproval(changeRequest, known) ?? toTriggerFlowApproval(changeRequest)
}

/** Is this a change to an existing user's repo access (as opposed to a role, or a user account)? */
export function isUserChange(approval: Approval): approval is RoleApproval {
  return approval.kind === 'role' && approval.changeRequest.entityType === 'USER'
}

/** Is this about a user who exists already, and so can be looked up? */
export function isAboutExistingUser(approval: Approval): boolean {
  if (approval.kind === 'role') return isUserChange(approval)
  return approval.kind === 'user-account' && approval.changeRequest.actionType !== 'CREATE_USER'
}

/** The places these requests touch together. */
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

  const values = valuesIn(changeRequest)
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

// Goes by the identifier alone, as TideCloak doesn't document the entity type or action of a trigger flow's request.
function toTriggerFlowApproval(changeRequest: ChangeRequest): TriggerFlowApproval | null {
  const id = valuesIn(changeRequest).map(value => TRIGGER_FLOW_IDENTIFIER.exec(value)?.[1]).find(found => found !== undefined)
  return id === undefined ? null : { kind: 'triggerFlow', changeRequest, triggerFlowId: Number(id) }
}

// The role a request creates, or null if it isn't one of the app's.
function newRoleIn(values: readonly string[]): ExistingRole | null {
  const role = values.map(roleFromRealmRole).find(found => found !== null)
  const stored = values.map(readStoredDescription).find(found => found !== null)
  return role && stored ? { ...role, ...stored } : null
}

// What a request does to a role. DELETE_ROLE is a guess at the name.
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

// Finds a field by name anywhere inside `value`, ignoring case and underscores.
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

// Everything a request names: its entity's id, and every string in its rows.
function valuesIn(changeRequest: ChangeRequest): string[] {
  return [changeRequest.entityId ?? '', ...stringsIn(unpackJson(changeRequest.rows))]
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
