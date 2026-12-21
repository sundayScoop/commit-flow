import type { Column } from '../../components/DataTable.tsx'
import type { Policy } from './policy.ts'
import { POLICY_ACTION_IDS, POLICY_ACTIONS } from './policyFlow.ts'
import RolePolicyCell from './RolePolicyCell.tsx'

/**
 * A column for each action a role can ask for, for a table of roles: the role's policy for it, as how many approvals
 * it needs, or "Set policy" if it has none (RolePolicyCell). Empty until the policies (usePolicies) have loaded: give
 * null until then.
 */
export function rolePolicyColumns(policies: readonly Policy[] | null): Column<{ name: string }>[] {
  return POLICY_ACTION_IDS.map(action => ({
    header: POLICY_ACTIONS[action],
    cell: role => policies && <RolePolicyCell request={{ role: role.name, action }} policies={policies} />,
  }))
}
