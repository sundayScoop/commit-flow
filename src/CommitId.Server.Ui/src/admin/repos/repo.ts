// What a repository's name can be, independent of any screen. No React and no network in here.
//
// Repositories are kept in CommitId.Server's database (api/commitid/repos.ts). Users reach one through
// a role, one within it (developer, qa, ...: realm roles "repo::<repo>::<role>") or a global one
// ("g-repo::<role>"). See roles/role.ts, which owns every kind of role.

// Letters, digits, '.', '_' and '-': the characters Git hosts accept in a repository name. No ':', so a role's
// "repo::<repo>::<role>" (roles/role.ts) can't be read two ways.
const NAME_CHARS = /^[A-Za-z0-9._-]+$/

/** Why `name` is not a usable repository name, or null if it is. Expects a trimmed name. */
export function validateRepoName(name: string): string | null {
  if (!name) return 'Enter a repository name.'
  if (name === '.' || name === '..') return "'.' and '..' are not repository names."
  return NAME_CHARS.test(name) ? null : "Use only letters, numbers, '.', '_' and '-'."
}
