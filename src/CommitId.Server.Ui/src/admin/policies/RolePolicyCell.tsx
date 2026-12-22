import LineIcon from '../../components/LineIcon.tsx'
import { countText } from '../../components/listText.ts'
import { scopeLabel, type RoleGroup } from '../roles/role.ts'
import { editPolicyHref, newPolicyHref } from './policyHrefs.ts'
import { policyFor, requesterLabel, type Policy, type PolicyRequest } from './policy.ts'
import { approvalsNeeded, POLICY_ACTIONS, type PolicyAction } from './policyFlow.ts'

type RolePolicyCellProps = {
  role: Pick<RoleGroup, 'name' | 'scopes'>
  action: PolicyAction
  policies: readonly Policy[]
}

// A table of roles' cell for one role and action (rolePolicyColumns.tsx): a chip for the role's policy in each place it
// applies, as it has its own in each. Each chip names its place when there are several.
export default function RolePolicyCell({ role, action, policies }: RolePolicyCellProps) {
  return (
    <span className="policy-chips">
      {role.scopes.map(scope => (
        <PolicyChip
          key={scopeLabel(scope)}
          request={{ role: role.name, scope, action }}
          policies={policies}
          place={role.scopes.length > 1 ? scopeLabel(scope) : null}
        />
      ))}
    </span>
  )
}

type PolicyChipProps = {
  request: PolicyRequest
  policies: readonly Policy[]
  /** Where the role applies, shown first; null to leave it out. */
  place: string | null
}

// If there's a policy for the request, how many approvals it needs ("1 approval required"), opening Edit Policy. If not, "Set
// policy", opening Create Policy with its flow starting from that request. Above the row's own link, where a row opens
// a page (app.css), so the chip is what's clicked. Each says which role and action it's for, for screen readers, as a
// table has many.
function PolicyChip({ request, policies, place }: PolicyChipProps) {
  const policy = policyFor(policies, request)
  const action = POLICY_ACTIONS[request.action].toLowerCase()
  const prefix = place && `${place}: `

  if (!policy) {
    return (
      <a className="policy-chip policy-chip-unset" href={newPolicyHref(request)}>
        <LineIcon path="M12 5v14M5 12h14" />
        {prefix}Set policy
        <span className="visually-hidden"> for {requesterLabel(request)} to {action}</span>
      </a>
    )
  }
  return (
    <a className="policy-chip" href={editPolicyHref(policy)}>
      <LineIcon path="M5 12.5l4.5 4.5L19 7.5" />
      {prefix}{approvalsText(approvalsNeeded(policy.flow))}
      <span className="visually-hidden">: {requesterLabel(request)}'s policy to {action}</span>
    </a>
  )
}

// "No approval required", "1 approval required", "2 approvals required".
function approvalsText(count: number): string {
  return `${count === 0 ? 'No approval' : countText(count, { one: 'approval', many: 'approvals' })} required`
}
