import type { ReactNode } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { useHttpClient } from '../../api/useHttpClient.ts'
import DataTable, { type Column, type RowLink } from '../../components/DataTable.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { usePagedSearch } from '../../hooks/usePagedSearch.ts'
import { scopeLabel } from '../roles/role.ts'
import { searchRepoTriggerFlows } from './triggerFlowsApi.ts'
import { editTriggerFlowHref } from './triggerFlowHrefs.ts'
import { triggerFlowLabel, requestOf, type TriggerFlow, type TriggerFlowRequest } from './triggerFlow.ts'
import { TRIGGER_FLOW_ACTIONS } from './flow.ts'

// A trigger flow has no name: its request is what identifies it.
const TRIGGER_FLOW_COLUMNS: readonly Column<TriggerFlow>[] = [
  requestColumn('Requested by', ({ role }) => role),
  requestColumn('Applies to', ({ scope }) => scopeLabel(scope)),
  requestColumn('Action', ({ action }) => TRIGGER_FLOW_ACTIONS[action]),
]

// A repo's Trigger Flows tab: the trigger flows that apply in it, each opening Edit Trigger Flow.
export default function TriggerFlowList({ repoName }: { repoName: string }) {
  const server = useHttpClient('')
  const { isInitializing } = useTideCloak()
  const triggerFlows = usePagedSearch(
    (query, page) => searchRepoTriggerFlows(server, repoName, query, page),
    { loadInitially: !isInitializing },
  )

  return (
    <>
      <SearchBar label="Search trigger flows" placeholder="Role name" onSearch={triggerFlows.search} busy={triggerFlows.loading} />

      <SearchResults
        search={triggerFlows}
        empty={query => (query ? `No trigger flows match "${query}".` : `No trigger flows apply in ${repoName} yet.`)}
        action="list trigger flows"
        forbidden="Your account can't list trigger flows."
      >
        {items => <DataTable rows={items} rowKey={triggerFlow => String(triggerFlow.id)} columns={TRIGGER_FLOW_COLUMNS} rowLink={editLink} />}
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
