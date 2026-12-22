import type { Column } from '../../components/DataTable.tsx'
import type { RoleGroup } from '../roles/role.ts'
import type { Policy } from './policy.ts'
import { POLICY_ACTION_IDS, POLICY_ACTIONS } from './policyFlow.ts'
import RolePolicyCell from './RolePolicyCell.tsx'

/**
 * A column for each action a role can ask for, for a table of roles: the role's policy for it in each place the role
 * applies, as how many approvals it needs, or "Create Policy" if it has none (RolePolicyCell). Pass null until the
 * policies (usePolicies) have loaded: the cells stay empty.
 */
export function rolePolicyColumns(policies: readonly Policy[] | null): Column<RoleGroup>[] {
  return POLICY_ACTION_IDS.map(action => ({
    header: POLICY_ACTIONS[action],
    cell: role => policies && <RolePolicyCell role={role} action={action} policies={policies} />,
  }))
}
