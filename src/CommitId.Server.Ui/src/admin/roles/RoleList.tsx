import { useMemo, useRef, useState } from 'react'
import type { HttpClient } from '../../api/httpClient.ts'
import type { Page, PageRequest } from '../../api/paging.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import DataTable, { type RowLink } from '../../components/DataTable.tsx'
import { listText } from '../../components/listText.ts'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { rolePolicyColumns } from '../policies/rolePolicyColumns.tsx'
import { usePolicies } from '../policies/usePolicies.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminSearch } from '../shared/useAdminSearch.ts'
import RepoFilterField from './RepoFilterField.tsx'
import { roleKeyText, shortScopeLabel, type RoleGroup } from './role.ts'
import { ROLE_GROUP_COLUMNS } from './roleColumns.ts'
import { addRoleHref, editRoleHref } from './roleHrefs.ts'

/**
 * Finds a page of roles to list, one row per role: one of rolesApi.ts's searches. `repoName` is the repo picked in
 * the list's repo filter, or null for any (always, for a list without one).
 */
export type RoleSearch = (
  admin: HttpClient,
  query: string,
  page: PageRequest,
  repoName: string | null,
) => Promise<Page<RoleGroup>>

type RoleListProps = {
  search: RoleSearch
  /** The search box's placeholder: what a search matches. */
  searchPlaceholder: string
  /** What to say when there are no roles to list at all. */
  noRoles: string
  /** Show a repo dropdown in the search bar, to list only one repo's roles (RepoFilterField). */
  repoFilter?: boolean
  /** Make each row open its role's Edit Role page. Only the Roles page does: roles are edited from there. */
  editLinks?: boolean
  /** The repo whose Roles tab this list is, if it is one: Add Role picks it, and leads back to it. */
  repoName?: string
}

// Roles, searchable and paged, one row per role with the places it applies and its policies (one per action: how many
// approvals it needs, or Create Policy: rolePolicyColumns.tsx), and a link to add one (AddRolePage). Which roles is up
// to the caller: every one, with every repo it's in, on the Roles page (RolesPage.tsx); a repo's own on its Manage
// Access page (RepoRoleList.tsx).
export default function RoleList({ search, searchPlaceholder, noRoles, repoFilter, editLinks, repoName }: RoleListProps) {
  const [pickedRepo, setPickedRepo] = useState<string | null>(null)
  // What the search reads the repo from: picking one searches at once, before the new state has rendered.
  const searchedRepo = useRef<string | null>(null)
  const roles = useAdminSearch((admin, query, page) => search(admin, query, page, searchedRepo.current))
  const policies = usePolicies()
  const loadedPolicies = policies.state.status === 'loaded' ? policies.state.data : null
  const columns = useMemo(() => [...ROLE_GROUP_COLUMNS, ...rolePolicyColumns(loadedPolicies)], [loadedPolicies])

  // The search typed last, again, from the first page, among the repo's roles.
  function pickRepo(name: string | null) {
    searchedRepo.current = name
    setPickedRepo(name)
    roles.search(roles.query)
  }

  function emptyText(query: string): string {
    if (query) return `No roles${pickedRepo ? ` in ${pickedRepo}` : ''} match "${query}".`
    return pickedRepo ? `${pickedRepo} has no roles yet.` : noRoles
  }

  return (
    <>
      <div className="toolbar">
        <SearchBar
          label="Search roles"
          placeholder={searchPlaceholder}
          onSearch={roles.search}
          busy={roles.loading}
          filters={repoFilter && <RepoFilterField value={pickedRepo} onChange={pickRepo} />}
        />
        <a className="btn btn-secondary" href={addRoleHref(repoName)}>Add Role</a>
      </div>

      {policies.state.status === 'failed' && (
        <ApiErrorMessage error={policies.state.error} action="list policies" forbidden="Your account can't list policies." />
      )}
      <SearchResults
        search={roles}
        empty={emptyText}
        action="list roles"
        forbidden={missingRoleMessage('list roles', 'view-realm')}
      >
        {items => (
          <DataTable rows={items} rowKey={roleKeyText} columns={columns} rowLink={editLinks ? editLink : undefined} />
        )}
      </SearchResults>
    </>
  )
}

function editLink(group: RoleGroup): RowLink {
  return { href: editRoleHref(group), label: `Edit ${group.name} (${listText(group.scopes.map(shortScopeLabel))})` }
}
