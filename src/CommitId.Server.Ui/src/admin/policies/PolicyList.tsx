import DataTable, { type Column } from '../../components/DataTable.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { usePagedSearch } from '../../hooks/usePagedSearch.ts'
import { href } from '../../routing/href.ts'
import { searchPolicies } from './policiesApi.ts'
import { requestOf, type Policy } from './policy.ts'
import { POLICY_ACTIONS } from './policyFlow.ts'

// A role can have a policy for each action, so the action tells its policies apart.
const POLICY_COLUMNS: readonly Column<Policy>[] = [
  { header: 'Policy', cell: policy => policy.name },
  { header: 'Requested by', cell: policy => requestOf(policy.flow)?.role },
  { header: 'Action', cell: policy => {
    const request = requestOf(policy.flow)
    return request && POLICY_ACTIONS[request.action]
  } },
]

// The policies, searchable and paged, and a link to create one (create/CreatePolicyPage.tsx). Policies are
// repo-agnostic, and kept in this browser for now (see policiesApi.ts). Shown on the Policies page, and as the
// Policies tab of each repo's Manage Access page.
export default function PolicyList() {
  const policies = usePagedSearch(searchPolicies, { loadInitially: true })

  return (
    <>
      <div className="toolbar">
        <SearchBar label="Search policies" placeholder="Policy name" onSearch={policies.search} busy={policies.loading} />
        <a className="btn btn-secondary" href={href('/admin-dashboard/policies/new')}>Add Policy</a>
      </div>

      <SearchResults
        search={policies}
        empty={query => (query ? `No policies match "${query}".` : 'There are no policies yet.')}
        action="list policies"
        // Nothing checks permissions yet; this is for when policies come from a server.
        forbidden="Your account can't list policies."
      >
        {items => <DataTable rows={items} rowKey={policy => policy.id} columns={POLICY_COLUMNS} />}
      </SearchResults>
    </>
  )
}
