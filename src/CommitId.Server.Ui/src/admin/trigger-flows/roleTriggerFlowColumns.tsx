import type { Column } from '../../components/DataTable.tsx'
import type { RoleGroup } from '../roles/role.ts'
import type { TriggerFlow } from './triggerFlow.ts'
import { TRIGGER_FLOW_ACTION_IDS, TRIGGER_FLOW_ACTIONS } from './flow.ts'
import RoleTriggerFlowCell from './RoleTriggerFlowCell.tsx'

/** A column of trigger flows per action, for a table of roles. Pass null while the trigger flows load. */
export function roleTriggerFlowColumns(triggerFlows: readonly TriggerFlow[] | null): Column<RoleGroup>[] {
  return TRIGGER_FLOW_ACTION_IDS.map(action => ({
    header: TRIGGER_FLOW_ACTIONS[action],
    cell: role => triggerFlows && <RoleTriggerFlowCell role={role} action={action} triggerFlows={triggerFlows} />,
  }))
}
