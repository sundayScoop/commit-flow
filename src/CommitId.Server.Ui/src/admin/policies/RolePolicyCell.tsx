import LineIcon from '../../components/LineIcon.tsx'
import { countText } from '../../components/listText.ts'
import { scopeLabel, type RoleGroup } from '../roles/role.ts'
import { editPolicyHref, newPolicyHref } from './policyHrefs.ts'
import { policyFor, policyLabel, type Policy, type PolicyRequest } from './policy.ts'
import { approvalsNeeded, type PolicyAction } from './policyFlow.ts'

type RolePolicyCellProps = {
  role: Pick<RoleGroup, 'name' | 'scopes'>
  action: PolicyAction
  policies: readonly Policy[]
}

// A table cell with a role's policies for one action, one per place it applies.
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

// A link to a policy, saying how many approvals it needs and tagged if it's pending, or to create it if there's none.
function PolicyChip({ request, policies, place }: PolicyChipProps) {
  const policy = policyFor(policies, request)
  const prefix = place && `${place}: `

  if (!policy) {
    return (
      <a className="policy-chip policy-chip-unset" href={newPolicyHref(request)}>
        <LineIcon name="plus" />
        {prefix}Create Policy
        <span className="visually-hidden">: {policyLabel(request)}</span>
      </a>
    )
  }
  return (
    <span className="policy-chip-row">
      <a className="policy-chip" href={editPolicyHref(policy)}>
        <LineIcon name="tick" />
        {prefix}{approvalsText(approvalsNeeded(policy.flow))}
        <span className="visually-hidden">: {policyLabel(request)}</span>
      </a>
      {policy.pending && <span className="badge">Pending</span>}
    </span>
  )
}

// "No approval required", "1 approval required", "2 approvals required".
function approvalsText(count: number): string {
  return `${count === 0 ? 'No approval' : countText(count, { one: 'approval', many: 'approvals' })} required`
}
