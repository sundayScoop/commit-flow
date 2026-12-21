import type { RealmRole } from '../../api/tidecloak/roles.ts'
import { repoFromRole, validateRepoName } from '../repos/repo.ts'

// What a role is in this app, independent of any screen. No React and no network in here.
//
// A role (developer, qa, ...) applies to one repository, or to every one. Both kinds are TideCloak realm roles,
// their parts joined by "::":
// - a role within a repository is "repo::<repo>::<role>", e.g. "repo::commit-id::developer";
// - a global role is "g-repo::<role>", e.g. "g-repo::developer": whoever holds it has that role in every repository.
// (A repository's own realm role is "repo:<repo>", with one ':': see repos/repo.ts.) A role name may have a ':',
// but never "::" and never at either end (validateRoleName), and a repository name has none, so no realm role name
// can be read two ways.
//
// A role's realm roles also share a GUID, in << >> at the end of each one's description ("Builds things
// <<3f2a9c1e-...>>"; see storedDescription), which identifies the role across repositories. A new role gets a new
// one; a role put in more repositories, from Add Role or Edit Role, keeps its own.

/** Joins the parts of a role's realm role name: "repo" :: "commit-id" :: "developer". Never in a name. */
export const ROLE_NAME_SEPARATOR = '::'
const ROLE_IN_REPO_PREFIX = 'repo::'
const GLOBAL_ROLE_PREFIX = 'g-repo::'

// Letters, digits, '.', '_', '-' and ':'.
const ROLE_NAME_CHARS = /^[A-Za-z0-9._:-]+$/

/** Where a role applies: one repository, or every one. */
export type RoleScope = { kind: 'repo'; repoName: string } | { kind: 'global' }

export type Role = {
  /** The name people see and type, e.g. "developer". */
  name: string
  scope: RoleScope
  /** The TideCloak realm role behind it, e.g. "repo::commit-id::developer" or "g-repo::developer". */
  realmRoleName: string
}

/** A role that exists, with what its realm role's description says (see readStoredDescription). */
export type ExistingRole = Role & {
  /** The description, without the GUID ('' for none). */
  description: string
  /** The role's GUID, from the end of the description; null if it has none. */
  guid: string | null
}

/**
 * A role as people think of it, apart from the realm roles behind it: "developer, in specific repositories" (one
 * realm role "repo::<repo>::developer" per repository that has it) or "developer, global" ("g-repo::developer").
 * What the Edit Role page edits.
 */
export type RoleKey = { name: string; kind: RoleScope['kind'] }

/** The role a realm role is part of: developer in repo a is part of "developer, in specific repositories". */
export function roleKeyOf(role: Role): RoleKey {
  return { name: role.name, kind: role.scope.kind }
}

/** A RoleKey as one string, e.g. "repo developer", to key a map or a list. (No role name has a space.) */
export function roleKeyText({ name, kind }: RoleKey): string {
  return `${kind} ${name}`
}

/** Realm roles of one role, together: the role, and the places they're in, in reading order. */
export type RoleGroup = RoleKey & { scopes: RoleScope[] }

/**
 * Realm roles grouped by the role they're part of (roleKeyOf), in reading order (compareRoles): developer in repos c
 * and d is one group, and a global developer another.
 */
export function groupRoles(roles: readonly Role[]): RoleGroup[] {
  const groups = new Map<string, RoleGroup>()
  for (const role of [...roles].sort(compareRoles)) {
    const key = roleKeyOf(role)
    const group = groups.get(roleKeyText(key))
    if (group) group.scopes.push(role.scope)
    else groups.set(roleKeyText(key), { ...key, scopes: [role.scope] })
  }
  return [...groups.values()]
}

/** A role's GUID, from its realm roles: they share it. Null if none has one. */
export function guidOf(roles: readonly ExistingRole[]): string | null {
  return roles.find(role => role.guid !== null)?.guid ?? null
}

// "<<GUID>>" at the very end, after a space (or alone).
const GUID_AT_END = /(?:^|\s+)<<([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})>>$/i

/** A realm role's description as TideCloak keeps it: the description, a space, then the role's GUID in << >>. */
export function storedDescription(description: string, guid: string): string {
  return `${description} <<${guid}>>`
}

/** A realm role's description as TideCloak keeps it, read back: the description, and the GUID at its end, if any. */
export function readStoredDescription(stored: string): { description: string; guid: string | null } {
  const match = GUID_AT_END.exec(stored)
  return match ? { description: stored.slice(0, match.index), guid: match[1] } : { description: stored, guid: null }
}

/**
 * Roles to create, all with one name and of one kind: one in each of these places, e.g. two repositories, or every
 * repository (global). An empty description means each gets its automatic one (automaticRoleDescription).
 */
export type NewRoles = { name: string; description: string; scopes: readonly RoleScope[] }

/** Why `name` is not a usable role name, or null if it is. Expects a trimmed name. */
export function validateRoleName(name: string): string | null {
  if (!name) return 'Enter a role name.'
  if (!ROLE_NAME_CHARS.test(name)) return "Use only letters, numbers, '.', '_', '-' and ':'."
  // "::" joins a realm role name's parts, and a ':' at either end would run into it ("g-repo:::dev").
  if (name.includes(ROLE_NAME_SEPARATOR)) return "A role name can't contain '::'."
  if (name.startsWith(':') || name.endsWith(':')) return "A role name can't start or end with ':'."
  return null
}

/** The realm role for a role: "repo::commit-id::developer", or "g-repo::developer" for a global one. */
export function roleRealmName(name: string, scope: RoleScope): string {
  return scope.kind === 'global'
    ? GLOBAL_ROLE_PREFIX + name
    : ROLE_IN_REPO_PREFIX + scope.repoName + ROLE_NAME_SEPARATOR + name
}

/** The role of this name in this place, e.g. one about to be created. */
export function roleIn(name: string, scope: RoleScope): Role {
  return { name, scope, realmRoleName: roleRealmName(name, scope) }
}

/**
 * The role a realm role stands for, if its name is exactly one of the two formats, and null for anything else:
 * - "repo::<repo>::<role>", a role within a repository;
 * - "g-repo::<role>", a global role.
 * Each name in it must pass the rule a typed one does (validateRepoName, validateRoleName), so a role the app could
 * not have created — "g-repo::dev ops", "repo::..::dev", "repo::a::b::c", "repo::a:::dev", "repo:a:dev" — is never
 * shown. This is the one place the UI reads role names, so every screen listing roles sees only these.
 */
export function roleFromRealmRole(realmRoleName: string): Role | null {
  if (realmRoleName.startsWith(ROLE_IN_REPO_PREFIX)) {
    const parts = realmRoleName.slice(ROLE_IN_REPO_PREFIX.length).split(ROLE_NAME_SEPARATOR)
    if (parts.length !== 2) return null
    const [repoName, name] = parts
    const valid = validateRepoName(repoName) === null && validateRoleName(name) === null
    return valid ? { name, scope: { kind: 'repo', repoName }, realmRoleName } : null
  }
  if (realmRoleName.startsWith(GLOBAL_ROLE_PREFIX)) {
    const name = realmRoleName.slice(GLOBAL_ROLE_PREFIX.length)
    return validateRoleName(name) === null ? { name, scope: { kind: 'global' }, realmRoleName } : null
  }
  return null
}

/**
 * The roles among these realm roles (roleFromRealmRole), in reading order (compareRoles). Any other realm role, such
 * as a repository's own ("repo:<repo>"), is left out.
 */
export function rolesIn(realmRoles: readonly RealmRole[]): Role[] {
  return realmRoles
    .map(realmRole => roleFromRealmRole(realmRole.name))
    .filter((role): role is Role => role !== null)
    .sort(compareRoles)
}

/**
 * Which repositories a realm role is about: a repository's own role ("repo:<repo>") and the roles within it are
 * about that repository, and a global role about every one. Null for any other realm role.
 */
export function scopeOfRealmRole(realmRoleName: string): RoleScope | null {
  const repo = repoFromRole(realmRoleName)
  return repo ? { kind: 'repo', repoName: repo.name } : (roleFromRealmRole(realmRoleName)?.scope ?? null)
}

/** The repositories' names among these scopes, leaving out global. */
export function repoNamesIn(scopes: readonly RoleScope[]): string[] {
  return scopes.flatMap(scope => (scope.kind === 'repo' ? [scope.repoName] : []))
}

/** Is the role one within this repository? A global role is within none. */
export function isRoleWithin(role: Role, repoName: string): boolean {
  return role.scope.kind === 'repo' && role.scope.repoName === repoName
}

/** Roles in reading order: by name, and for the same name, repositories' roles by repository, then the global one. */
export function compareRoles(a: Role, b: Role): number {
  return a.name.localeCompare(b.name) || compareScopes(a.scope, b.scope)
}

/** Scopes in reading order: repositories by name, then global. */
function compareScopes(a: RoleScope, b: RoleScope): number {
  if (a.kind === 'global' || b.kind === 'global') return Number(a.kind === 'global') - Number(b.kind === 'global')
  return a.repoName.localeCompare(b.repoName)
}

/** The scopes, each once, in reading order (compareScopes): repositories by name, then global. */
export function distinctScopes(scopes: readonly RoleScope[]): RoleScope[] {
  const sorted = [...scopes].sort(compareScopes)
  // Sorted, the same scope repeated sits side by side: keep the first of each run.
  return sorted.filter((scope, i) => i === 0 || compareScopes(sorted[i - 1], scope) !== 0)
}

/** Where a role applies, as people read it: the repository's name, or "All repos". */
export function scopeLabel(scope: RoleScope): string {
  return scope.kind === 'global' ? 'All repos' : scope.repoName
}

/** A role as a message names it: "developer (commit-id)", or "developer (All repos)" for a global one. */
export function roleLabel({ name, scope }: Role): string {
  return `${name} (${scopeLabel(scope)})`
}

/** The description a role gets when it's given none, e.g. "developer in Git repository commit-id". */
export function automaticRoleDescription(name: string, scope: RoleScope): string {
  return scope.kind === 'global' ? `${name} in every Git repository` : `${name} in Git repository ${scope.repoName}`
}

/**
 * What roles of this name in these places get as their automatic description, for a Description field's
 * placeholder: the description itself for one place, an example ("e.g. ...") for several; null for none.
 */
export function automaticDescriptionExample(name: string, scopes: readonly RoleScope[]): string | null {
  const [first, ...more] = scopes
  if (!name || !first) return null
  const description = automaticRoleDescription(name, first)
  return more.length > 0 ? `e.g. ${description}` : description
}
