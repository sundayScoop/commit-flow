import { useId } from 'react'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import DataTable, { type Column } from '../../components/DataTable.tsx'
import { scopeLabel, type RoleScope } from '../roles/role.ts'
import ManagePolicyLink from './ManagePolicyLink.tsx'
import { policyFor, type Policy, type PolicyRequest } from './policy.ts'
import { POLICY_ACTION_IDS, POLICY_ACTIONS } from './policyFlow.ts'
import { usePolicies } from './usePolicies.ts'

type RolePoliciesSectionProps = {
  role: string
  /** Every place the role applies: it has its own policies in each. */
  scopes: readonly RoleScope[]
}

// A role's Policies, on its Edit Role page: for each place it applies and action it can ask for, whether it has a
// policy ("Set" or "Not set"), and Manage Policy.
export default function RolePoliciesSection({ role, scopes }: RolePoliciesSectionProps) {
  const { state } = usePolicies()
  const headingId = useId()
  const requests = scopes.flatMap(scope => POLICY_ACTION_IDS.map((action): PolicyRequest => ({ role, scope, action })))

  return (
    <section className="page-section" aria-labelledby={headingId}>
      <h2 id={headingId}>Policies</h2>
      {state.status === 'loading' && <p className="message">Loading policies...</p>}
      {state.status === 'failed' && (
        <ApiErrorMessage error={state.error} action="list policies" forbidden="Your account can't list policies." />
      )}
      {state.status === 'loaded' && (
        <DataTable
          rows={requests}
          rowKey={({ scope, action }) => `${scopeLabel(scope)} ${action}`}
          columns={requestColumns(state.data)}
          actions={request => <ManagePolicyLink request={request} policies={state.data} />}
        />
      )}
    </section>
  )
}

function requestColumns(policies: readonly Policy[]): Column<PolicyRequest>[] {
  return [
    { header: 'Applies to', cell: ({ scope }) => scopeLabel(scope) },
    { header: 'Action', cell: ({ action }) => POLICY_ACTIONS[action] },
    {
      header: 'Policy',
      cell: request => (policyFor(policies, request) ? 'Set' : <span className="role-policy-unset">Not set</span>),
    },
  ]
}
