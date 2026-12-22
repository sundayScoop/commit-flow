import DataTable, { type Column, type RowLink } from '../../components/DataTable.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { usePagedSearch } from '../../hooks/usePagedSearch.ts'
import { scopeLabel } from '../roles/role.ts'
import { searchPolicies } from './policiesApi.ts'
import { editPolicyHref } from './policyHrefs.ts'
import { requesterLabel, requestOf, type Policy } from './policy.ts'
import { POLICY_ACTIONS } from './policyFlow.ts'

// A policy has no name: its request (a role, where it applies, asking for an action) is what tells it apart.
const POLICY_COLUMNS: readonly Column<Policy>[] = [
  { header: 'Requested by', cell: policy => requestOf(policy.flow)?.role },
  { header: 'Applies to', cell: policy => {
    const request = requestOf(policy.flow)
    return request && scopeLabel(request.scope)
  } },
  { header: 'Action', cell: policy => {
    const request = requestOf(policy.flow)
    return request && POLICY_ACTIONS[request.action]
  } },
]

// The policies, searchable and paged, each row opening its Edit Policy page. No way to create one here: a policy is
// created for a role, from Set Policy beside it (RolePolicyCell.tsx). Kept in this browser for now (see
// policiesApi.ts). Every policy on the Policies page; given a repo, those that apply in it (its own roles' and global
// ones'), for the Policies tab of its Manage Access page.
export default function PolicyList({ repoName }: { repoName?: string }) {
  const policies = usePagedSearch((query, page) => searchPolicies(query, page, repoName), { loadInitially: true })

  return (
    <>
      <SearchBar label="Search policies" placeholder="Role name" onSearch={policies.search} busy={policies.loading} />

      <SearchResults
        search={policies}
        empty={query => (query ? `No policies match "${query}".` : repoName ? `No policies apply in ${repoName} yet.` : 'There are no policies yet.')}
        action="list policies"
        // Nothing checks permissions yet; this is for when policies come from a server.
        forbidden="Your account can't list policies."
      >
        {items => <DataTable rows={items} rowKey={policy => policy.id} columns={POLICY_COLUMNS} rowLink={editLink} />}
      </SearchResults>
    </>
  )
}

// e.g. "Edit developer (a)'s policy to sign git commit".
function editLink(policy: Policy): RowLink {
  const request = requestOf(policy.flow)
  const label = request
    ? `Edit ${requesterLabel(request)}'s policy to ${POLICY_ACTIONS[request.action].toLowerCase()}`
    : 'Edit policy'
  return { href: editPolicyHref(policy), label }
}
