import { href } from '../../routing/href.ts'
import { validateRepoName } from './repo.ts'

// The URL of the Add Repo page. It can name the repo to add, which fills in the form's name:
// /admin-dashboard/repos/new?name=commit-id.

const NAME_PARAM = 'name'

/** The URL of the Add Repo page, with the name filled in if given. */
export function addRepoHref(name?: string): string {
  const page = href('/admin-dashboard/repos/new')
  return name ? `${page}?${new URLSearchParams({ [NAME_PARAM]: name })}` : page
}

/** The repo name the Add Repo page's query string gives; '' if none, or something that can't be a repo's name. */
export function repoNameFromQuery(query: URLSearchParams): string {
  const name = query.get(NAME_PARAM) ?? ''
  return validateRepoName(name) === null ? name : ''
}
