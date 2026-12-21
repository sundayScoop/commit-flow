import { useId } from 'react'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import DataTable, { type Column } from '../../components/DataTable.tsx'
import ManagePolicyLink from './ManagePolicyLink.tsx'
import { policyFor, type Policy } from './policy.ts'
import { POLICY_ACTION_IDS, POLICY_ACTIONS, type PolicyAction } from './policyFlow.ts'
import { usePolicies } from './usePolicies.ts'

// A role's Policies, on its Edit Role page: for each action it can ask for, whether it has a policy for it ("Set" or
// "Not set"), and Manage Policy.
export default function RolePoliciesSection({ role }: { role: string }) {
  const { state } = usePolicies()
  const headingId = useId()

  return (
    <section className="page-section" aria-labelledby={headingId}>
      <h2 id={headingId}>Policies</h2>
      {state.status === 'loading' && <p className="message">Loading policies...</p>}
      {state.status === 'failed' && (
        <ApiErrorMessage error={state.error} action="list policies" forbidden="Your account can't list policies." />
      )}
      {state.status === 'loaded' && (
        <DataTable
          rows={POLICY_ACTION_IDS}
          rowKey={action => action}
          columns={actionColumns(role, state.data)}
          actions={action => <ManagePolicyLink request={{ role, action }} policies={state.data} />}
        />
      )}
    </section>
  )
}

function actionColumns(role: string, policies: readonly Policy[]): Column<PolicyAction>[] {
  return [
    { header: 'Action', cell: action => POLICY_ACTIONS[action] },
    {
      header: 'Policy',
      cell: action => (policyFor(policies, { role, action }) ? 'Set' : <span className="role-policy-unset">Not set</span>),
    },
  ]
}
