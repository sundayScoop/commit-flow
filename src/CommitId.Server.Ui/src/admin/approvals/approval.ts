// Which change requests the Approvals page shows, independent of any screen. No React and no network in here.
//
// Two kinds, and nothing else waiting in TideCloak (other roles, clients, realm settings, ...):
// - repo: realm roles named "repo:<name>" (see repos/repo.ts) being created or changed, and users being given
//   or losing one;
// - user-account: a user account being created or deleted.
//
// TideCloak can't filter its list that way (it filters by status only), so the page fetches every pending
// request and keeps these. How a request's `rows` spell out the change isn't documented; what's been seen is
// database rows (a new role's ID, NAME, REALM_ID, ...) with the full representation as JSON in REP_JSON. So
// this looks through all of it: for a repo role by name, or by id for requests that refer to existing roles by
// id; and for a user's fields by name, ignoring case and underscores (USERNAME, username, FIRST_NAME, ...).

import type { ChangeRequest } from '../../api/tidecloak/changeRequests.ts'
import type { TideCloakUser } from '../../api/tidecloak/users.ts'
import { repoOfRealmRole, type Repo } from '../repos/repo.ts'
import { unpackJson } from './unpackJson.ts'

/** A change request the Approvals page shows. */
export type Approval = RepoApproval | UserAccountApproval

/** A change to repositories: a repo role created or changed, or a user given or losing one. */
export type RepoApproval = {
  kind: 'repo'
  changeRequest: ChangeRequest
  /** The repositories it touches, by name, sorted. */
  repos: string[]
  /** For a change to a user (granting or removing repo access): who, when they could be looked up. */
  user?: TideCloakUser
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

/** The repository roles that exist, by role id. */
export type RepoRolesById = ReadonlyMap<string, Repo>

// Realm roles themselves, and users' role mappings. Repo changes on anything else aren't this page's.
const REPO_ENTITY_TYPES: ReadonlySet<string> = new Set(['ROLE', 'USER'])

// Creating and deleting user accounts. DELETE_USER is a guess at the name, by analogy with CREATE_USER.
const USER_ACCOUNT_ACTIONS: ReadonlySet<string> = new Set(['CREATE_USER', 'DELETE_USER'])

/** The request as the page shows it, or null when the page leaves it out. */
export function toApproval(changeRequest: ChangeRequest, repoRolesById: RepoRolesById): Approval | null {
  if (USER_ACCOUNT_ACTIONS.has(changeRequest.actionType)) {
    return { kind: 'user-account', changeRequest, details: userDetailsIn(unpackJson(changeRequest.rows)) }
  }
  return toRepoApproval(changeRequest, repoRolesById)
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

/** "First Last (username)", or whatever part of that is known. */
export function userDetailsLabel({ username, email, firstName, lastName }: UserDetails): string | undefined {
  const name = [firstName, lastName].filter(Boolean).join(' ')
  const handle = username ?? email
  if (name && handle) return `${name} (${handle})`
  return name || handle
}

function toRepoApproval(changeRequest: ChangeRequest, repoRolesById: RepoRolesById): RepoApproval | null {
  if (!REPO_ENTITY_TYPES.has(changeRequest.entityType)) return null

  const repos = new Set<string>()
  for (const value of [changeRequest.entityId ?? '', ...stringsIn(unpackJson(changeRequest.rows))]) {
    // A repo's own role, or a role within it (repo:<repo>:developer): either way, a change about that repo.
    const repo = repoOfRealmRole(value) ?? repoRolesById.get(value)
    if (repo) repos.add(repo.name)
  }
  return repos.size > 0 ? { kind: 'repo', changeRequest, repos: [...repos].sort() } : null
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
