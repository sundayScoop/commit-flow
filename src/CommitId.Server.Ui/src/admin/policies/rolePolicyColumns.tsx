import type { Column } from '../../components/DataTable.tsx'
import type { RoleGroup } from '../roles/role.ts'
import type { Policy } from './policy.ts'
import { POLICY_ACTION_IDS, POLICY_ACTIONS } from './policyFlow.ts'
import RolePolicyCell from './RolePolicyCell.tsx'

/** A column of policies per action, for a table of roles. Pass null while the policies load. */
export function rolePolicyColumns(policies: readonly Policy[] | null): Column<RoleGroup>[] {
  return POLICY_ACTION_IDS.map(action => ({
    header: POLICY_ACTIONS[action],
    cell: role => policies && <RolePolicyCell role={role} action={action} policies={policies} />,
  }))
}
