import DataTable, { type Column } from '../../../components/DataTable.tsx'
import SearchBar from '../../../components/SearchBar.tsx'
import SearchResults from '../../../components/SearchResults.tsx'
import { usePagedSearch } from '../../../hooks/usePagedSearch.ts'
import { href } from '../../../routing/href.ts'
import { searchPolicies } from './policiesApi.ts'
import { requesterOf, type Policy } from './policy.ts'

const POLICY_COLUMNS: readonly Column<Policy>[] = [
  { header: 'Policy', cell: policy => policy.name },
  { header: 'Requested by', cell: policy => requesterOf(policy.flow) },
]

// Manage Access tab: the repo's policies, searchable and paged, and a link to create one (create/CreatePolicyPage.tsx).
// They are kept in this browser for now (see policiesApi.ts).
export default function RepoPoliciesTab({ repoName }: { repoName: string }) {
  const policies = usePagedSearch((query, page) => searchPolicies(repoName, query, page), { loadInitially: true })

  return (
    <>
      <div className="toolbar">
        <SearchBar label="Search policies" placeholder="Policy name" onSearch={policies.search} busy={policies.loading} />
        <a className="btn btn-secondary" href={href('/admin-dashboard/manage-access/:repoName/policies/new', { repoName })}>
          Create Policy
        </a>
      </div>

      <SearchResults
        search={policies}
        empty={query => (query ? `No policies match "${query}".` : `${repoName} has no policies yet.`)}
        action="list policies"
        // Nothing checks permissions yet; this is for when policies come from a server.
        forbidden="Your account can't list policies."
      >
        {items => <DataTable rows={items} rowKey={policy => policy.id} columns={POLICY_COLUMNS} />}
      </SearchResults>
    </>
  )
}
