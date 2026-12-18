// What a repository is in this app, independent of any screen. No React and no network in here.
//
// A repository is a TideCloak realm role named "repo:<name>". The users holding that role are the ones
// assigned to the repository.
//
// A role within a repository (developer, qa, ...) is another realm role, "repo:<repo>:<role>", e.g.
// "repo:commit-id:developer". Neither name can contain ':' (see NAME_CHARS), so the separator is unambiguous:
// "repo:a:developer" is always the developer role of repo "a", never a repository called "a:developer".

const REPO_ROLE_PREFIX = 'repo:'
const SEPARATOR = ':'

export type Repo = {
  /** The name people see and type, e.g. "commit-id". */
  name: string
  /** The TideCloak realm role behind it, e.g. "repo:commit-id". */
  roleName: string
}

export function repoRoleName(name: string): string {
  return REPO_ROLE_PREFIX + name
}

/** The repository a realm role stands for, or null for any other role (a role within a repository included). */
export function repoFromRole(roleName: string): Repo | null {
  if (!roleName.startsWith(REPO_ROLE_PREFIX)) return null
  const name = roleName.slice(REPO_ROLE_PREFIX.length)
  return name.includes(SEPARATOR) ? null : { name, roleName }
}

/** A role within a repository, e.g. developer in commit-id. */
export type RepoRole = {
  repoName: string
  /** The name people see and type, e.g. "developer". */
  name: string
  /** The TideCloak realm role behind it, e.g. "repo:commit-id:developer". */
  roleName: string
}

/**
 * The roles every repository is offered with one press of a button. developer comes with a policy
 * (manage-access/policies/defaultPolicies.ts).
 */
export const DEFAULT_REPO_ROLES: readonly string[] = ['developer', 'qa']

export function repoRoleRealmName(repoName: string, role: string): string {
  return repoRoleName(repoName) + SEPARATOR + role
}

/** The role within a repository that a realm role stands for, or null for any other role. */
export function repoRoleFromRealmRole(roleName: string): RepoRole | null {
  if (!roleName.startsWith(REPO_ROLE_PREFIX)) return null
  const [repoName, name, ...rest] = roleName.slice(REPO_ROLE_PREFIX.length).split(SEPARATOR)
  return repoName && name && rest.length === 0 ? { repoName, name, roleName } : null
}

/** The repository a realm role belongs to: its own role, or one of the roles within it. Null for other roles. */
export function repoOfRealmRole(roleName: string): Repo | null {
  const repoRole = repoRoleFromRealmRole(roleName)
  return repoRole ? { name: repoRole.repoName, roleName: repoRoleName(repoRole.repoName) } : repoFromRole(roleName)
}

// Letters, digits, '.', '_' and '-': the characters Git hosts accept in a repository name. Role names follow
// the same rule, which keeps ':' free as the separator.
const NAME_CHARS = /^[A-Za-z0-9._-]+$/

/** Why `name` is not a usable repository name, or null if it is. Expects a trimmed name. */
export function validateRepoName(name: string): string | null {
  if (!name) return 'Enter a repository name.'
  if (!NAME_CHARS.test(name)) return "Use only letters, numbers, '.', '_' and '-'."
  if (name === '.' || name === '..') return "'.' and '..' are not repository names."
  return null
}

/** Why `name` is not a usable name for a role within a repository, or null if it is. Expects a trimmed name. */
export function validateRepoRoleName(name: string): string | null {
  if (!name) return 'Enter a role name.'
  if (!NAME_CHARS.test(name)) return "Use only letters, numbers, '.', '_' and '-'."
  return null
}
