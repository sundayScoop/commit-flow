import { countText } from '../../components/listText.ts'

// What the Git Repos table shows about a repo besides its name, and how it words it. No React and no network in
// here.

/** What a repo has. No users: they reach a repo only through a role. */
export type RepoSummary = {
  /** The names of the roles within it, e.g. ['developer', 'qa']: not the global ones, which every repo has. */
  roles: readonly string[]
  /** How many policies apply to it. */
  policies: number
}

/** In place of a count of 0 or an empty list. */
const NONE = 'None'

/** e.g. "developer · qa", or "None". */
export function rolesText(roles: readonly string[]): string {
  return roles.length > 0 ? roles.join(' · ') : NONE
}

/** e.g. "2 policies", "1 policy", or "None". */
export function policiesText(count: number): string {
  return count === 0 ? NONE : countText(count, { one: 'policy', many: 'policies' })
}
