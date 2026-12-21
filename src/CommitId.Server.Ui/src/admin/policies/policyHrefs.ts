import { href } from '../../routing/href.ts'
import { validateRoleName } from '../roles/role.ts'
import { policyFor, type Policy, type PolicyRequest } from './policy.ts'
import { POLICY_ACTION_IDS, type PolicyAction } from './policyFlow.ts'

// The URLs of the Create Policy and Edit Policy pages. Create Policy is given the request the new policy is for, as a
// policy is only created for a role: /admin-dashboard/policies/new?role=developer&action=sign-commit. Kept apart from
// the pages, so the screens that link to them don't import them.

const ROLE_PARAM = 'role'
const ACTION_PARAM = 'action'

/** The URL of the Create Policy page for `request`: its flow starts with it. */
export function newPolicyHref(request: PolicyRequest): string {
  const query = new URLSearchParams({ [ROLE_PARAM]: request.role, [ACTION_PARAM]: request.action })
  return `${href('/admin-dashboard/policies/new')}?${query}`
}

/** The URL of a policy's Edit Policy page. */
export function editPolicyHref({ id }: Policy): string {
  return href('/admin-dashboard/policies/:id', { id })
}

/**
 * Where to manage the policy for `request` (a role asking for an action): its Edit Policy page, or, when the role has
 * no policy for that action, Create Policy starting with that request.
 */
export function managePolicyHref(policies: readonly Policy[], request: PolicyRequest): string {
  const policy = policyFor(policies, request)
  return policy ? editPolicyHref(policy) : newPolicyHref(request)
}

/** The request Create Policy's query string says to start with; null if none, or not a role and an action. */
export function requestFromQuery(query: URLSearchParams): PolicyRequest | null {
  const role = query.get(ROLE_PARAM)
  const action = query.get(ACTION_PARAM)
  if (!role || validateRoleName(role) !== null || !isPolicyAction(action)) return null
  return { role, action }
}

function isPolicyAction(value: string | null): value is PolicyAction {
  return (POLICY_ACTION_IDS as readonly (string | null)[]).includes(value)
}
