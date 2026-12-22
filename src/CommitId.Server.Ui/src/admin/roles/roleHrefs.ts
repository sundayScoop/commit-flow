import { href } from '../../routing/href.ts'
import { validateRepoName } from '../repos/repo.ts'
import type { RoleKey } from './role.ts'

// The URLs of the Add Role and Edit Role pages. Add Role's can name the repo it was opened from, which its form picks
// and whose Roles tab its back link returns to: /admin-dashboard/roles/new?repo=commit-id. Kept apart from the pages, so
// the screens that link to them don't import them.

const REPO_PARAM = 'repo'

/** The URL of the Add Role page, opened from `fromRepo`'s Roles tab if given. */
export function addRoleHref(fromRepo?: string): string {
  const page = href('/admin-dashboard/roles/new')
  return fromRepo ? `${page}?${new URLSearchParams({ [REPO_PARAM]: fromRepo })}` : page
}

/**
 * The URL of a role's Edit Role page:
 * /admin-dashboard/roles/repo/developer (developer, in specific repositories), or
 * /admin-dashboard/roles/global/developer.
 */
export function editRoleHref({ name, kind }: RoleKey): string {
  return kind === 'repo'
    ? href('/admin-dashboard/roles/repo/:name', { name })
    : href('/admin-dashboard/roles/global/:name', { name })
}

/** The repo the Add Role page's query string says it was opened from; null if none, or something that can't be a repo's name. */
export function openedFromRepo(query: URLSearchParams): string | null {
  const repoName = query.get(REPO_PARAM)
  return repoName && validateRepoName(repoName) === null ? repoName : null
}
