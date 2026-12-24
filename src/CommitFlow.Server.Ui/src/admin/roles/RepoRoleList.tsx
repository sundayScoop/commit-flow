import { useMemo } from 'react'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import DataTable from '../../components/DataTable.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminSearch } from '../shared/useAdminSearch.ts'
import { roleTriggerFlowColumns } from '../trigger-flows/roleTriggerFlowColumns.tsx'
import { useTriggerFlows } from '../trigger-flows/useTriggerFlows.ts'
import { roleKeyText } from './role.ts'
import { ROLE_GROUP_COLUMNS } from './roleColumns.ts'
import { addRoleHref } from './roleHrefs.ts'
import { searchRepoRoles } from './rolesApi.ts'

// A repo's Roles tab: its own roles, not the global ones, with their trigger flows.
export default function RepoRoleList({ repoName }: { repoName: string }) {
  const roles = useAdminSearch((admin, query, page) => searchRepoRoles(admin, repoName, query, page))
  const { state: triggerFlows } = useTriggerFlows()
  const loadedTriggerFlows = triggerFlows.status === 'loaded' ? triggerFlows.data : null
  const columns = useMemo(() => [...ROLE_GROUP_COLUMNS, ...roleTriggerFlowColumns(loadedTriggerFlows)], [loadedTriggerFlows])

  return (
    <>
      <div className="toolbar">
        <SearchBar label="Search roles" placeholder="Start of a role name" onSearch={roles.search} busy={roles.loading} />
        <a className="btn btn-secondary" href={addRoleHref(repoName)}>Add Role</a>
      </div>

      {triggerFlows.status === 'failed' && (
        <ApiErrorMessage
          error={triggerFlows.error}
          action="list trigger flows"
          forbidden="Your account can't list trigger flows."
        />
      )}
      <SearchResults
        search={roles}
        empty={query => (query ? `No roles match "${query}".` : `${repoName} has no roles yet.`)}
        action="list roles"
        forbidden={missingRoleMessage('list roles', 'view-realm')}
      >
        {items => <DataTable rows={items} rowKey={roleKeyText} columns={columns} />}
      </SearchResults>
    </>
  )
}
