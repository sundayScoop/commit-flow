import LineIcon from '../../components/LineIcon.tsx'
import { countText } from '../../components/listText.ts'
import { scopeLabel, type RoleGroup } from '../roles/role.ts'
import { editTriggerFlowHref, newTriggerFlowHref } from './triggerFlowHrefs.ts'
import { triggerFlowFor, triggerFlowLabel, type TriggerFlow, type TriggerFlowRequest } from './triggerFlow.ts'
import { approvalsNeeded, type TriggerFlowAction } from './flow.ts'

type RoleTriggerFlowCellProps = {
  role: Pick<RoleGroup, 'name' | 'scopes'>
  action: TriggerFlowAction
  triggerFlows: readonly TriggerFlow[]
}

// A table cell with a role's trigger flows for one action, one per place it applies.
export default function RoleTriggerFlowCell({ role, action, triggerFlows }: RoleTriggerFlowCellProps) {
  return (
    <span className="trigger-flow-chips">
      {role.scopes.map(scope => (
        <TriggerFlowChip
          key={scopeLabel(scope)}
          request={{ role: role.name, scope, action }}
          triggerFlows={triggerFlows}
          place={role.scopes.length > 1 ? scopeLabel(scope) : null}
        />
      ))}
    </span>
  )
}

type TriggerFlowChipProps = {
  request: TriggerFlowRequest
  triggerFlows: readonly TriggerFlow[]
  /** Where the role applies, shown first; null to leave it out. */
  place: string | null
}

// A link to a trigger flow, saying how many approvals it needs and tagged if it's pending, or to create it if there's
// none.
function TriggerFlowChip({ request, triggerFlows, place }: TriggerFlowChipProps) {
  const triggerFlow = triggerFlowFor(triggerFlows, request)
  const prefix = place && `${place}: `

  if (!triggerFlow) {
    return (
      <a className="trigger-flow-chip trigger-flow-chip-unset" href={newTriggerFlowHref(request)}>
        <LineIcon name="plus" />
        {prefix}Create Trigger Flow
        <span className="visually-hidden">: {triggerFlowLabel(request)}</span>
      </a>
    )
  }
  return (
    <span className="trigger-flow-chip-row">
      <a className="trigger-flow-chip" href={editTriggerFlowHref(triggerFlow)}>
        <LineIcon name="tick" />
        {prefix}{approvalsText(approvalsNeeded(triggerFlow.flow))}
        <span className="visually-hidden">: {triggerFlowLabel(request)}</span>
      </a>
      {triggerFlow.pending && <span className="badge">Pending</span>}
    </span>
  )
}

// "No approval required", "1 approval required", "2 approvals required".
function approvalsText(count: number): string {
  return `${count === 0 ? 'No approval' : countText(count, { one: 'approval', many: 'approvals' })} required`
}
