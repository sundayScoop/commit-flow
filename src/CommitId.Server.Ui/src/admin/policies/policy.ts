import { POLICY_ACTION_IDS, POLICY_ACTIONS, type PolicyAction, type PolicyFlow } from './policyFlow.ts'

// What a policy is in this app, independent of any screen. No React and no network in here.
//
// A policy is repo-agnostic, and belongs to the request its flow starts with: someone holding a role asking for an
// action. When someone holding that role asks for that action, the policy's flow is what has to happen. So a role
// asks for each action through one policy at most, or it would be unclear which applies, and a policy needs no name:
// it is known by its request.

export type Policy = { id: string; flow: PolicyFlow }

/** A policy to create: the flow it requires (one findProblems has nothing to say about). */
export type NewPolicy = { flow: PolicyFlow }

/** What a policy is for: a role asking for an action, e.g. developer asking to sign a git commit. */
export type PolicyRequest = { role: string; action: PolicyAction }

/** The flow's request: the role that makes it and the action it asks for; null for a flow without one. */
export function requestOf(flow: PolicyFlow): PolicyRequest | null {
  for (const step of flow.steps) if (step.kind === 'request') return { role: step.role, action: step.action }
  return null
}

/** A flow with only `request` in it: where a new policy for that request starts. */
export function flowStartingWith(request: PolicyRequest): PolicyFlow {
  return { steps: [{ id: crypto.randomUUID(), kind: 'request', ...request }], links: [] }
}

/** The policy among `policies` for `request` (the same role asking for the same action), if any. */
export function policyFor(policies: readonly Policy[], { role, action }: PolicyRequest): Policy | undefined {
  return policies.find(policy => {
    const other = requestOf(policy.flow)
    return other?.role === role && other.action === action
  })
}

/** Why a second policy can't be for `request`, which another policy already is. */
export function requestTakenMessage({ role, action }: PolicyRequest): string {
  return (
    `${role} already has a policy to ${POLICY_ACTIONS[action].toLowerCase()}: ` +
    'a role asks for each action through one policy only.'
  )
}

/** For sorting policies by their request: by role name, then action (in POLICY_ACTION_IDS' order). */
export function comparePolicies(a: Policy, b: Policy): number {
  const [x, y] = [requestOf(a.flow), requestOf(b.flow)]
  if (!x || !y) return x ? -1 : y ? 1 : 0 // a policy without a request (never saved) last
  return x.role.localeCompare(y.role) || POLICY_ACTION_IDS.indexOf(x.action) - POLICY_ACTION_IDS.indexOf(y.action)
}
