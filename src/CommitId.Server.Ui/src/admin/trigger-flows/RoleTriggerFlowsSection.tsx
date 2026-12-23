import { useId } from 'react'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import DataTable, { type Column } from '../../components/DataTable.tsx'
import { scopeLabel, type RoleScope } from '../roles/role.ts'
import ManageTriggerFlowLink from './ManageTriggerFlowLink.tsx'
import { triggerFlowFor, type TriggerFlow, type TriggerFlowRequest } from './triggerFlow.ts'
import { TRIGGER_FLOW_ACTION_IDS, TRIGGER_FLOW_ACTIONS } from './flow.ts'
import { useTriggerFlows } from './useTriggerFlows.ts'

type RoleTriggerFlowsSectionProps = {
  role: string
  /** Every place the role applies: it has its own trigger flows in each. */
  scopes: readonly RoleScope[]
}

// A role's trigger flows on its Edit Role page, one row per place and action.
export default function RoleTriggerFlowsSection({ role, scopes }: RoleTriggerFlowsSectionProps) {
  const { state } = useTriggerFlows()
  const headingId = useId()
  const requests = scopes.flatMap(scope => TRIGGER_FLOW_ACTION_IDS.map((action): TriggerFlowRequest => ({ role, scope, action })))

  return (
    <section className="page-section" aria-labelledby={headingId}>
      <h2 id={headingId}>Trigger Flows</h2>
      {state.status === 'loading' && <p className="message">Loading trigger flows...</p>}
      {state.status === 'failed' && (
        <ApiErrorMessage error={state.error} action="list trigger flows" forbidden="Your account can't list trigger flows." />
      )}
      {state.status === 'loaded' && (
        <DataTable
          rows={requests}
          rowKey={({ scope, action }) => `${scopeLabel(scope)} ${action}`}
          columns={requestColumns(state.data)}
          actions={request => <ManageTriggerFlowLink request={request} triggerFlows={state.data} />}
        />
      )}
    </section>
  )
}

function requestColumns(triggerFlows: readonly TriggerFlow[]): Column<TriggerFlowRequest>[] {
  return [
    { header: 'Applies to', cell: ({ scope }) => scopeLabel(scope) },
    { header: 'Action', cell: ({ action }) => TRIGGER_FLOW_ACTIONS[action] },
    { header: 'Trigger Flow', cell: request => <TriggerFlowStatus triggerFlow={triggerFlowFor(triggerFlows, request)} /> },
  ]
}

// "Not Set", "Pending" or "Set".
function TriggerFlowStatus({ triggerFlow }: { triggerFlow: TriggerFlow | undefined }) {
  if (!triggerFlow) return <span className="role-trigger-flow-unset">Not Set</span>
  return triggerFlow.pending ? <span className="badge">Pending</span> : 'Set'
}
