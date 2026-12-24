import DataTable, { type Column } from '../../components/DataTable.tsx'
import LineIcon from '../../components/LineIcon.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { useServerSearch } from '../shared/useServerSearch.ts'
import ConnectedRolesCell from './ConnectedRolesCell.tsx'
import type { TriggerFlow } from './triggerFlow.ts'
import { NAME_COLUMN, STATUS_COLUMN, triggerFlowLink, TYPE_COLUMN } from './triggerFlowColumns.tsx'
import { newTriggerFlowHref } from './triggerFlowHrefs.ts'
import { searchTriggerFlows } from './triggerFlowsApi.ts'

const COLUMNS: readonly Column<TriggerFlow>[] = [
  NAME_COLUMN,
  { header: 'Roles Connected', cell: triggerFlow => <ConnectedRolesCell triggerFlow={triggerFlow} /> },
  TYPE_COLUMN,
  STATUS_COLUMN,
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
        {items => <DataTable rows={items} rowKey={({ id }) => String(id)} columns={COLUMNS} rowLink={triggerFlowLink} />}
      </SearchResults>
    </main>
  )
}
