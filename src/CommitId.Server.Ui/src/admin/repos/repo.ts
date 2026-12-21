// What a repository is in this app, independent of any screen. No React and no network in here.
//
// A repository is a TideCloak realm role named "repo:<name>". Users aren't given it: they reach a repository
// through a role, one within it (developer, qa, ...: realm roles "repo::<repo>::<role>") or a global one
// ("g-repo::<role>"). See roles/role.ts, which owns every kind of role.

export const REPO_ROLE_PREFIX = 'repo:'

export type Repo = {
  /** The name people see and type, e.g. "commit-id". */
  name: string
  /** The TideCloak realm role behind it, e.g. "repo:commit-id". */
  realmRoleName: string
}

export function repoRoleName(name: string): string {
  return REPO_ROLE_PREFIX + name
}

/** The repository a realm role stands for, or null for any other role (a role within a repository included). */
export function repoFromRole(realmRoleName: string): Repo | null {
  if (!realmRoleName.startsWith(REPO_ROLE_PREFIX)) return null
  const name = realmRoleName.slice(REPO_ROLE_PREFIX.length)
  // A role within a repository starts "repo:" too ("repo::<repo>::<role>"), but no repository name has a ':'.
  return name.includes(':') ? null : { name, realmRoleName }
}

// Letters, digits, '.', '_' and '-': the characters Git hosts accept in a repository name. No ':', so neither
// "repo:<repo>" nor a role's "repo::<repo>::<role>" (roles/role.ts) can be read two ways.
const NAME_CHARS = /^[A-Za-z0-9._-]+$/

/** Why `name` is not a usable repository name, or null if it is. Expects a trimmed name. */
export function validateRepoName(name: string): string | null {
  if (!name) return 'Enter a repository name.'
  if (name === '.' || name === '..') return "'.' and '..' are not repository names."
  return NAME_CHARS.test(name) ? null : "Use only letters, numbers, '.', '_' and '-'."
}
