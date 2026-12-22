import type { ReactNode } from 'react'
import DataTable, { type Column, type RowLink } from '../../components/DataTable.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { usePagedSearch } from '../../hooks/usePagedSearch.ts'
import { scopeLabel } from '../roles/role.ts'
import { searchRepoPolicies } from './policiesApi.ts'
import { editPolicyHref } from './policyHrefs.ts'
import { policyLabel, requestOf, type Policy, type PolicyRequest } from './policy.ts'
import { POLICY_ACTIONS } from './policyFlow.ts'

// A policy has no name: its request (a role, where it applies, asking for an action) is what tells it apart.
const POLICY_COLUMNS: readonly Column<Policy>[] = [
  requestColumn('Requested by', ({ role }) => role),
  requestColumn('Applies to', ({ scope }) => scopeLabel(scope)),
  requestColumn('Action', ({ action }) => POLICY_ACTIONS[action]),
]

// The policies that apply in a repo (its own roles' and global ones'), searchable and paged, each row opening its Edit
// Policy page: the Policies tab of the repo's Manage Access page. No way to create one here: a policy is created for a
// role, from Create Policy beside it (RolePolicyCell.tsx). Kept in this browser for now (see policiesApi.ts).
export default function PolicyList({ repoName }: { repoName: string }) {
  const policies = usePagedSearch((query, page) => searchRepoPolicies(repoName, query, page), { loadInitially: true })

  return (
    <>
      <SearchBar label="Search policies" placeholder="Role name" onSearch={policies.search} busy={policies.loading} />

      <SearchResults
        search={policies}
        empty={query => (query ? `No policies match "${query}".` : `No policies apply in ${repoName} yet.`)}
        action="list policies"
        // Nothing checks permissions yet; this is for when policies come from a server.
        forbidden="Your account can't list policies."
      >
        {items => <DataTable rows={items} rowKey={policy => policy.id} columns={POLICY_COLUMNS} rowLink={editLink} />}
      </SearchResults>
    </>
  )
}

// A column showing part of each policy's request.
function requestColumn(header: string, cell: (request: PolicyRequest) => ReactNode): Column<Policy> {
  return {
    header,
    cell: policy => {
      const request = requestOf(policy.flow)
      return request && cell(request)
    },
  }
}

// e.g. "Edit Git Commit Policy for developer (a)".
function editLink(policy: Policy): RowLink {
  const request = requestOf(policy.flow)
  return { href: editPolicyHref(policy), label: `Edit ${request ? policyLabel(request) : 'policy'}` }
}
