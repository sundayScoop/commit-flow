import { useMemo } from 'react'
import DataTable, { type Column } from '../../components/DataTable.tsx'
import LineIcon from '../../components/LineIcon.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { roleLabel } from '../roles/role.ts'
import { useServerSearch } from '../shared/useServerSearch.ts'
import { rolesInRepo, type TriggerFlow } from './triggerFlow.ts'
import { NAME_COLUMN, STATUS_COLUMN, triggerFlowLink, TYPE_COLUMN } from './triggerFlowColumns.tsx'
import { newTriggerFlowInRepoHref } from './triggerFlowHrefs.ts'
import { searchRepoTriggerFlows } from './triggerFlowsApi.ts'

// A repo's Trigger Flows tab: the trigger flows connected to a role that applies in it, each opening Edit
// Trigger Flow, and a button to create one.
export default function TriggerFlowList({ repoName }: { repoName: string }) {
  const triggerFlows = useServerSearch((server, query, page) => searchRepoTriggerFlows(server, repoName, query, page))
  const columns = useMemo(() => [NAME_COLUMN, rolesColumn(repoName), TYPE_COLUMN, STATUS_COLUMN], [repoName])

  return (
    <>
      <div className="toolbar">
        <SearchBar label="Search trigger flows" placeholder="Trigger flow name" onSearch={triggerFlows.search} busy={triggerFlows.loading} />
        <a className="btn btn-secondary" href={newTriggerFlowInRepoHref(repoName)}>
          <LineIcon name="plus" />
          Create Flow
        </a>
      </div>

      <SearchResults
        search={triggerFlows}
        empty={query => (query ? `No trigger flows match "${query}".` : `No trigger flows apply in ${repoName} yet.`)}
        action="list trigger flows"
        forbidden="Your account can't list trigger flows."
      >
        {items => <DataTable rows={items} rowKey={({ id }) => String(id)} columns={columns} rowLink={triggerFlowLink} />}
      </SearchResults>
    </>
  )
}

// The connected roles that apply in this repo, e.g. "developer (tide-js), qa (global)".
function rolesColumn(repoName: string): Column<TriggerFlow> {
  return {
    header: 'Connected Roles',
    cell: triggerFlow =>
      rolesInRepo(triggerFlow, repoName).map(({ role, scope }) => roleLabel({ name: role, scope })).join(', '),
  }
}
