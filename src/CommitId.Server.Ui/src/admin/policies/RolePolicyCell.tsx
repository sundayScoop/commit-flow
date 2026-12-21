import { countText } from '../../components/listText.ts'
import { editPolicyHref, newPolicyHref } from './policyHrefs.ts'
import { policyFor, type Policy, type PolicyRequest } from './policy.ts'
import { approvalsNeeded, POLICY_ACTIONS } from './policyFlow.ts'

// A table of roles' cell for one role and action (rolePolicyColumns.tsx). If the role has a policy for the action,
// how many approvals it needs ("1 approval"), opening Edit Policy. If not, "Set policy", opening Create Policy with
// its flow starting from that request. Above the row's own link, where a row opens a page (app.css), so the chip is
// what's clicked. Each says which role and action it's for, for screen readers, as a table has one per role and
// action.
export default function RolePolicyCell({ request, policies }: { request: PolicyRequest; policies: readonly Policy[] }) {
  const policy = policyFor(policies, request)
  const action = POLICY_ACTIONS[request.action].toLowerCase()

  if (!policy) {
    return (
      <a className="policy-chip policy-chip-unset" href={newPolicyHref(request)}>
        <ChipIcon path="M12 5v14M5 12h14" />
        Set policy
        <span className="visually-hidden"> for {request.role} to {action}</span>
      </a>
    )
  }
  return (
    <a className="policy-chip" href={editPolicyHref(policy)}>
      <ChipIcon path="M5 12.5l4.5 4.5L19 7.5" />
      {approvalsText(approvalsNeeded(policy.flow))}
      <span className="visually-hidden">: {request.role}'s policy to {action}</span>
    </a>
  )
}

// "No approval", "1 approval", "2 approvals".
function approvalsText(count: number): string {
  return count === 0 ? 'No approval' : countText(count, { one: 'approval', many: 'approvals' })
}

// Decorative: the chip's text says it all.
function ChipIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="square">
      <path d={path} />
    </svg>
  )
}
