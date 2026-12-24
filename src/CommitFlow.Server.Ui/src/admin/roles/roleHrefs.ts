import { href } from '../../routing/href.ts'
import { validateRepoName } from '../repos/repo.ts'
import type { RoleKey } from './role.ts'

// The URLs of the role pages. Kept apart from the pages, so linking to them doesn't import them.

const REPO_PARAM = 'repo'

/** The URL of the Add Role page, opened from `fromRepo`'s Roles tab if given. */
export function addRoleHref(fromRepo?: string): string {
  const page = href('/admin-dashboard/roles/new')
  return fromRepo ? `${page}?${new URLSearchParams({ [REPO_PARAM]: fromRepo })}` : page
}

/** The URL of a role's Edit Role page. */
export function editRoleHref({ name, kind }: RoleKey): string {
  return kind === 'repo'
    ? href('/admin-dashboard/roles/repo/:name', { name })
    : href('/admin-dashboard/roles/global/:name', { name })
}

/** Reads which repo Add Role was opened from; null if none, or not a valid name. */
export function openedFromRepo(query: URLSearchParams): string | null {
  const repoName = query.get(REPO_PARAM)
  return repoName && validateRepoName(repoName) === null ? repoName : null
}
