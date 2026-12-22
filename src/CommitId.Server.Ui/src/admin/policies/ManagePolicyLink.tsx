import { managePolicyHref } from './policyHrefs.ts'
import { policyLabel, type Policy, type PolicyRequest } from './policy.ts'

type ManagePolicyLinkProps = {
  /** A role, where it applies, asking for an action: the policy to manage is the one for it. */
  request: PolicyRequest
  /** Every policy (usePolicies), to find it in. */
  policies: readonly Policy[]
}

// Opens the policy for a request, or Create Policy if it has none.
export default function ManagePolicyLink({ request, policies }: ManagePolicyLinkProps) {
  return (
    <a className="btn btn-secondary btn-small" href={managePolicyHref(policies, request)}>
      Manage Policy
      <span className="visually-hidden">: {policyLabel(request)}</span>
    </a>
  )
}
