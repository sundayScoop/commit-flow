import DataTable, { type Column, type RowLink } from '../../components/DataTable.tsx'
import LineIcon from '../../components/LineIcon.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { useServerSearch } from '../shared/useServerSearch.ts'
import ConnectedRolesCell from './ConnectedRolesCell.tsx'
import { ACTIONS } from './flow.ts'
import { requestActionOf, type TriggerFlow } from './triggerFlow.ts'
import { editTriggerFlowHref, newTriggerFlowHref } from './triggerFlowHrefs.ts'
import { searchTriggerFlows } from './triggerFlowsApi.ts'

const COLUMNS: readonly Column<TriggerFlow>[] = [
  { header: 'Name', cell: ({ name }) => name },
  { header: 'Roles Connected', cell: triggerFlow => <ConnectedRolesCell triggerFlow={triggerFlow} /> },
  { header: 'Type', cell: triggerFlowType },
  { header: 'Status', cell: ({ pending }) => (pending ? <span className="badge">Pending</span> : 'Ready') },
]

// The Trigger Flows page: every trigger flow, each opening Edit Trigger Flow.
export default function TriggerFlowsPage() {
  const triggerFlows = useServerSearch(searchTriggerFlows)

  return (
    <main className="page">
      <h1>Trigger Flows</h1>
      <div className="toolbar">
        <SearchBar
          label="Search trigger flows"
          placeholder="Trigger flow name"
          onSearch={triggerFlows.search}
          busy={triggerFlows.loading}
        />
        <a className="btn btn-secondary" href={newTriggerFlowHref()}>
          <LineIcon name="plus" />
          Create Flow
        </a>
      </div>
      <SearchResults
        search={triggerFlows}
        empty={query => (query ? `No trigger flows match "${query}".` : 'There are no trigger flows yet.')}
        action="list trigger flows"
        forbidden="Your account can't list trigger flows."
      >
        {items => <DataTable rows={items} rowKey={({ id }) => String(id)} columns={COLUMNS} rowLink={editLink} />}
      </SearchResults>
    </main>
  )
}

function triggerFlowType({ flow }: TriggerFlow): string | null {
  const action = requestActionOf(flow)
  return action && ACTIONS[action].type
}

function editLink(triggerFlow: TriggerFlow): RowLink {
  return { href: editTriggerFlowHref(triggerFlow), label: `${triggerFlow.pending ? 'View' : 'Edit'} ${triggerFlow.name}` }
}
