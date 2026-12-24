// What a repository's name can be, independent of any screen.

// What Git hosts accept in a name. No ':', which separates the parts of a role's name (roles/role.ts).
const NAME_CHARS = /^[A-Za-z0-9._-]+$/

/** Why `name` is not a usable repository name, or null if it is. Expects a trimmed name. */
export function validateRepoName(name: string): string | null {
  if (!name) return 'Enter a repository name.'
  if (name === '.' || name === '..') return "'.' and '..' are not repository names."
  return NAME_CHARS.test(name) ? null : "Use only letters, numbers, '.', '_' and '-'."
}
