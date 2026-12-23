import { useMemo, useRef, useState } from 'react'
import type { HttpClient } from '../../api/httpClient.ts'
import type { Page, PageRequest } from '../../api/paging.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import DataTable, { type RowLink } from '../../components/DataTable.tsx'
import { listText } from '../../components/listText.ts'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { roleTriggerFlowColumns } from '../trigger-flows/roleTriggerFlowColumns.tsx'
import { useTriggerFlows } from '../trigger-flows/useTriggerFlows.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminSearch } from '../shared/useAdminSearch.ts'
import RepoFilterField from './RepoFilterField.tsx'
import { roleKeyText, shortScopeLabel, type RoleGroup } from './role.ts'
import { ROLE_GROUP_COLUMNS } from './roleColumns.ts'
import { addRoleHref, editRoleHref } from './roleHrefs.ts'

/** Finds a page of roles, in `repoName` if one is picked in the filter. */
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
  /** Make each row open its role's Edit Role page. */
  editLinks?: boolean
  /** The repo whose Roles tab this list is, if it is one: Add Role picks it, and leads back to it. */
  repoName?: string
}

// A searchable list of roles with their trigger flows, shared by the Roles page and a repo's Roles tab.
export default function RoleList({ search, searchPlaceholder, noRoles, repoFilter, editLinks, repoName }: RoleListProps) {
  const [pickedRepo, setPickedRepo] = useState<string | null>(null)
  // A ref, as picking a repo searches at once, before the new state has rendered.
  const searchedRepo = useRef<string | null>(null)
  const roles = useAdminSearch((admin, query, page) => search(admin, query, page, searchedRepo.current))
  const triggerFlows = useTriggerFlows()
  const loadedTriggerFlows = triggerFlows.state.status === 'loaded' ? triggerFlows.state.data : null
  const columns = useMemo(() => [...ROLE_GROUP_COLUMNS, ...roleTriggerFlowColumns(loadedTriggerFlows)], [loadedTriggerFlows])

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

      {triggerFlows.state.status === 'failed' && (
        <ApiErrorMessage error={triggerFlows.state.error} action="list trigger flows" forbidden="Your account can't list trigger flows." />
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
