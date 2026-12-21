import DataTable, { type Column, type RowLink } from '../../components/DataTable.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { usePagedSearch } from '../../hooks/usePagedSearch.ts'
import { searchPolicies } from './policiesApi.ts'
import { editPolicyHref } from './policyHrefs.ts'
import { requestOf, type Policy } from './policy.ts'
import { POLICY_ACTIONS } from './policyFlow.ts'

// A policy has no name: its request (a role asking for an action) is what tells it apart.
const POLICY_COLUMNS: readonly Column<Policy>[] = [
  { header: 'Requested by', cell: policy => requestOf(policy.flow)?.role },
  { header: 'Action', cell: policy => {
    const request = requestOf(policy.flow)
    return request && POLICY_ACTIONS[request.action]
  } },
]

// The policies, searchable and paged, each row opening its Edit Policy page. No way to create one here: a policy is
// created for a role, from Set Policy beside it (RolePolicyCell.tsx). Policies are repo-agnostic, and kept in this
// browser for now (see policiesApi.ts). Shown on the Policies page, and as the Policies tab of each repo's Manage
// Access page.
export default function PolicyList() {
  const policies = usePagedSearch(searchPolicies, { loadInitially: true })

  return (
    <>
      <SearchBar label="Search policies" placeholder="Role name" onSearch={policies.search} busy={policies.loading} />

      <SearchResults
        search={policies}
        empty={query => (query ? `No policies match "${query}".` : 'There are no policies yet.')}
        action="list policies"
        // Nothing checks permissions yet; this is for when policies come from a server.
        forbidden="Your account can't list policies."
      >
        {items => <DataTable rows={items} rowKey={policy => policy.id} columns={POLICY_COLUMNS} rowLink={editLink} />}
      </SearchResults>
    </>
  )
}

// e.g. "Edit developer's policy to sign git commit".
function editLink(policy: Policy): RowLink {
  const request = requestOf(policy.flow)
  const label = request
    ? `Edit ${request.role}'s policy to ${POLICY_ACTIONS[request.action].toLowerCase()}`
    : 'Edit policy'
  return { href: editPolicyHref(policy), label }
}
