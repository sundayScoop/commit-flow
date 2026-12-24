import type { ReactNode } from 'react'
import DataTable, { type Column, type RowLink } from '../../components/DataTable.tsx'
import LineIcon from '../../components/LineIcon.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { scopeLabel } from '../roles/role.ts'
import { useServerSearch } from '../shared/useServerSearch.ts'
import { searchRepoTriggerFlows } from './triggerFlowsApi.ts'
import { editTriggerFlowHref, newTriggerFlowInRepoHref } from './triggerFlowHrefs.ts'
import { triggerFlowLabel, requestOf, type TriggerFlow, type TriggerFlowRequest } from './triggerFlow.ts'
import { triggerFlowKind } from './flow.ts'

const TRIGGER_FLOW_COLUMNS: readonly Column<TriggerFlow>[] = [
  requestColumn('Requested by', ({ role }) => role),
  requestColumn('Applies to', ({ scope }) => scopeLabel(scope)),
  requestColumn('Action', ({ action }) => triggerFlowKind(action)),
]

// A repo's Trigger Flows tab: the trigger flows that apply in it, each opening Edit Trigger Flow, and a button to create one.
export default function TriggerFlowList({ repoName }: { repoName: string }) {
  const triggerFlows = useServerSearch((server, query, page) => searchRepoTriggerFlows(server, repoName, query, page))

  return (
    <>
      <div className="toolbar">
        <SearchBar label="Search trigger flows" placeholder="Role name" onSearch={triggerFlows.search} busy={triggerFlows.loading} />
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
        {items => <DataTable rows={items} rowKey={({ id }) => String(id)} columns={TRIGGER_FLOW_COLUMNS} rowLink={editLink} />}
      </SearchResults>
    </>
  )
}

// A column showing part of each trigger flow's request.
function requestColumn(header: string, cell: (request: TriggerFlowRequest) => ReactNode): Column<TriggerFlow> {
  return {
    header,
    cell: triggerFlow => {
      const request = requestOf(triggerFlow.flow)
      return request && cell(request)
    },
  }
}

// e.g. "Edit Git Commit Trigger Flow for developer (a)".
function editLink(triggerFlow: TriggerFlow): RowLink {
  const request = requestOf(triggerFlow.flow)
  return { href: editTriggerFlowHref(triggerFlow), label: `Edit ${request ? triggerFlowLabel(request) : 'trigger flow'}` }
}
