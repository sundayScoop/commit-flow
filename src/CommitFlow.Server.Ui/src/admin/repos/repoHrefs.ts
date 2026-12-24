import { href } from '../../routing/href.ts'
import { validateRepoName } from './repo.ts'

// The URL of the Add Repo page, which can carry the name to start with.

const NAME_PARAM = 'name'

/** The URL of the Add Repo page, with the name filled in if given. */
export function addRepoHref(name?: string): string {
  const page = href('/admin-dashboard/repos/new')
  return name ? `${page}?${new URLSearchParams({ [NAME_PARAM]: name })}` : page
}

/** Reads the repo name from Add Repo's query string; '' if it isn't a valid one. */
export function repoNameFromQuery(query: URLSearchParams): string {
  const name = query.get(NAME_PARAM) ?? ''
  return validateRepoName(name) === null ? name : ''
}
