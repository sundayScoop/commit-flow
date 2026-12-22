import { managePolicyHref } from './policyHrefs.ts'
import { requesterLabel, type Policy, type PolicyRequest } from './policy.ts'
import { POLICY_ACTIONS } from './policyFlow.ts'

type ManagePolicyLinkProps = {
  /** A role, where it applies, asking for an action: the policy to manage is the one for it. */
  request: PolicyRequest
  /** Every policy (usePolicies), to find it in. */
  policies: readonly Policy[]
}

// "Manage Policy", for a role and an action: opens the policy the role asks for that action through, or, when it has
// none, Create Policy with its flow starting from that request (policyHrefs.ts). Named for the role, place and action
// too, as a table has one for each.
export default function ManagePolicyLink({ request, policies }: ManagePolicyLinkProps) {
  return (
    <a className="btn btn-secondary btn-small" href={managePolicyHref(policies, request)}>
      Manage Policy
      <span className="visually-hidden"> for {requesterLabel(request)}: {POLICY_ACTIONS[request.action]}</span>
    </a>
  )
}
