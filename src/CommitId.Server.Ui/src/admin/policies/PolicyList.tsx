import type { ReactNode } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { useHttpClient } from '../../api/useHttpClient.ts'
import DataTable, { type Column, type RowLink } from '../../components/DataTable.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { usePagedSearch } from '../../hooks/usePagedSearch.ts'
import { scopeLabel } from '../roles/role.ts'
import { searchRepoPolicies } from './policiesApi.ts'
import { editPolicyHref } from './policyHrefs.ts'
import { policyLabel, requestOf, type Policy, type PolicyRequest } from './policy.ts'
import { POLICY_ACTIONS } from './policyFlow.ts'

// A policy has no name: its request is what identifies it.
const POLICY_COLUMNS: readonly Column<Policy>[] = [
  requestColumn('Requested by', ({ role }) => role),
  requestColumn('Applies to', ({ scope }) => scopeLabel(scope)),
  requestColumn('Action', ({ action }) => POLICY_ACTIONS[action]),
]

// A repo's Policies tab: the policies that apply in it, each opening Edit Policy.
export default function PolicyList({ repoName }: { repoName: string }) {
  const server = useHttpClient('')
  const { isInitializing } = useTideCloak()
  const policies = usePagedSearch(
    (query, page) => searchRepoPolicies(server, repoName, query, page),
    { loadInitially: !isInitializing },
  )

  return (
    <>
      <SearchBar label="Search policies" placeholder="Role name" onSearch={policies.search} busy={policies.loading} />

      <SearchResults
        search={policies}
        empty={query => (query ? `No policies match "${query}".` : `No policies apply in ${repoName} yet.`)}
        action="list policies"
        forbidden="Your account can't list policies."
      >
        {items => <DataTable rows={items} rowKey={policy => String(policy.id)} columns={POLICY_COLUMNS} rowLink={editLink} />}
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
