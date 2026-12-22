import type { RealmRole } from '../../api/tidecloak/roles.ts'
import { validateRepoName } from '../repos/repo.ts'

// What a role is, independent of any screen.
//
// A role applies in one repository or in every one, and is kept as TideCloak realm roles:
// - "repo::<repo>::<role>" within a repository;
// - "g-repo::<role>" globally.
//
// A role's realm roles share a GUID, at the end of their descriptions, which ties them together across
// repositories. A realm role without one isn't one of the app's.

/** Joins the parts of a realm role's name, so never allowed within a part. */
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

/** A role with what its realm role's description says (see readStoredDescription). */
export type ExistingRole = Role & {
  /** The description, without the GUID. */
  description: string
  /** The role's GUID, from the end of the description. */
  guid: string
}

/**
 * A role as people think of it: one name, either in specific repositories or global, whatever realm roles are
 * behind it.
 */
export type RoleKey = { name: string; kind: RoleScope['kind'] }

/** The role a realm role is part of. */
export function roleKeyOf(role: Role): RoleKey {
  return { name: role.name, kind: role.scope.kind }
}

/** A RoleKey as one string, to key a map or a list. */
export function roleKeyText({ name, kind }: RoleKey): string {
  return `${kind} ${name}`
}

/** A role by its name alone, with every place roles of that name apply, in reading order. */
export type NamedRole = { name: string; scopes: RoleScope[] }

/** Is the role global, and in none of these places as a repository's own? */
export function isOnlyGlobal({ scopes }: NamedRole): boolean {
  return scopes.every(scope => scope.kind === 'global')
}

/**
 * The roles that can act on a request made in `scope`: the repo's own and the global ones, or every role for a
 * global request.
 */
export function rolesActingIn(roles: readonly Role[], scope: RoleScope): NamedRole[] {
  const byName = new Map<string, NamedRole>()
  for (const role of [...roles].sort(compareRoles)) {
    if (scope.kind === 'repo' && !appliesTo(role.scope, scope.repoName)) continue
    const named = byName.get(role.name)
    if (named) named.scopes.push(role.scope)
    else byName.set(role.name, { name: role.name, scopes: [role.scope] })
  }
  return [...byName.values()]
}

/** Realm roles of one role, together: the role, and the places they're in, in reading order. */
export type RoleGroup = RoleKey & { scopes: RoleScope[] }

/** Groups realm roles by the role they're part of. */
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

// "<<GUID>>" at the very end, after a space.
const GUID_AT_END = / <<([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})>>$/i

/** A description as TideCloak keeps it, with the role's GUID at the end. */
export function storedDescription(description: string, guid: string): string {
  return `${description} <<${guid}>>`
}

/** Reads back what storedDescription wrote; null if there's no GUID. */
export function readStoredDescription(stored: string): { description: string; guid: string } | null {
  const match = GUID_AT_END.exec(stored)
  return match && { description: stored.slice(0, match.index), guid: match[1] }
}

/** Roles to create: one name, in each of these places. An empty description means an automatic one. */
export type NewRoles = { name: string; description: string; scopes: readonly RoleScope[] }

/** Why `name` is not a usable role name, or null if it is. Expects a trimmed name. */
export function validateRoleName(name: string): string | null {
  if (!name) return 'Enter a role name.'
  if (!ROLE_NAME_CHARS.test(name)) return "Use only letters, numbers, '.', '_', '-' and ':'."
  // A ':' at either end would run into the separator.
  if (name.includes(ROLE_NAME_SEPARATOR)) return "A role name can't contain '::'."
  if (name.startsWith(':') || name.endsWith(':')) return "A role name can't start or end with ':'."
  return null
}

/** The name of the realm role behind a role. */
export function roleRealmName(name: string, scope: RoleScope): string {
  return scope.kind === 'global'
    ? GLOBAL_ROLE_PREFIX + name
    : ROLE_IN_REPO_PREFIX + scope.repoName + ROLE_NAME_SEPARATOR + name
}

/** The role of this name in this place, e.g. one about to be created. */
export function roleIn(name: string, scope: RoleScope): Role {
  return { name, scope, realmRoleName: roleRealmName(name, scope) }
}

/** Reads a role from a realm role's name; null if it isn't exactly in the app's format. */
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

/** Reads a role from a realm role; null if it isn't one of the app's. */
export function existingRoleFrom({ name, description = '' }: Pick<RealmRole, 'name' | 'description'>): ExistingRole | null {
  const role = roleFromRealmRole(name)
  const stored = readStoredDescription(description)
  return role && stored && { ...role, ...stored }
}

/** The app's roles among these realm roles, sorted. */
export function rolesIn(realmRoles: readonly RealmRole[]): ExistingRole[] {
  return realmRoles
    .map(existingRoleFrom)
    .filter(role => role !== null)
    .sort(compareRoles)
}

/** The repositories' names among these scopes, leaving out global. */
export function repoNamesIn(scopes: readonly RoleScope[]): string[] {
  return scopes.flatMap(scope => (scope.kind === 'repo' ? [scope.repoName] : []))
}

/** Is the role one within this repository? A global role is within none. */
export function isRoleWithin(role: Role, repoName: string): boolean {
  return role.scope.kind === 'repo' && role.scope.repoName === repoName
}

/** Does the scope take in this repository? Its own does, and global does. */
export function appliesTo(scope: RoleScope, repoName: string): boolean {
  return scope.kind === 'global' || scope.repoName === repoName
}

/** Sorts roles by name, then place, global last. */
export function compareRoles(a: Role, b: Role): number {
  return a.name.localeCompare(b.name) || compareScopes(a.scope, b.scope)
}

/** Scopes in reading order: repositories by name, then global. 0 only for the same scope. */
export function compareScopes(a: RoleScope, b: RoleScope): number {
  if (a.kind === 'global' || b.kind === 'global') return Number(a.kind === 'global') - Number(b.kind === 'global')
  return a.repoName.localeCompare(b.repoName)
}

/** The scopes, each once, in reading order (compareScopes): repositories by name, then global. */
export function distinctScopes(scopes: readonly RoleScope[]): RoleScope[] {
  const sorted = [...scopes].sort(compareScopes)
  // Sorted, the same scope repeated sits side by side: keep the first of each run.
  return sorted.filter((scope, i) => i === 0 || compareScopes(sorted[i - 1], scope) !== 0)
}

/** Where a role applies, as people read it: the repository's name, or "All repos (global)". */
export function scopeLabel(scope: RoleScope): string {
  return scope.kind === 'global' ? 'All repos (global)' : scope.repoName
}

/** The same, short enough for brackets after a role's name: the repository's name, or "global". */
export function shortScopeLabel(scope: RoleScope): string {
  return scope.kind === 'global' ? 'global' : scope.repoName
}

/** A role as messages name it, e.g. "developer (commit-id)" or "developer (global)". */
export function roleLabel({ name, scope }: Pick<Role, 'name' | 'scope'>): string {
  return `${name} (${shortScopeLabel(scope)})`
}

/** The description a role gets when it's given none, e.g. "developer in Git repository commit-id". */
export function automaticRoleDescription(name: string, scope: RoleScope): string {
  return scope.kind === 'global' ? `${name} in every Git repository` : `${name} in Git repository ${scope.repoName}`
}

/** An example of the automatic description, for a placeholder; null until there's a name and a place. */
export function automaticDescriptionExample(name: string, scopes: readonly RoleScope[]): string | null {
  const [first, ...more] = scopes
  if (!name || !first) return null
  const description = automaticRoleDescription(name, first)
  return more.length > 0 ? `e.g. ${description}` : description
}
