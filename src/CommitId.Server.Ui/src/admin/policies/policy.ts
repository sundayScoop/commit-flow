import { POLICY_ACTIONS, type PolicyAction, type PolicyFlow } from './policyFlow.ts'

// What a policy is in this app, independent of any screen. No React and no network in here.
//
// A policy is repo-agnostic, and belongs to the request its flow starts with: someone holding a role asking for an
// action. When someone holding that role asks for that action, the policy's flow is what has to happen. So a role
// asks for each action through one policy at most, or it would be unclear which applies.

export type Policy = {
  id: string
  /** The name people see and type. */
  name: string
  flow: PolicyFlow
}

/** A policy to create: its name and the flow it requires (one findProblems has nothing to say about). */
export type NewPolicy = { name: string; flow: PolicyFlow }

/** What a policy is for: a role asking for an action, e.g. developer asking to sign a git commit. */
export type PolicyRequest = { role: string; action: PolicyAction }

/** Why `name` is not a usable policy name, or null if it is. Expects a trimmed name. */
export function validatePolicyName(name: string): string | null {
  return name ? null : 'Enter a policy name.'
}

/** The flow's request: the role that makes it and the action it asks for; null for a flow without one. */
export function requestOf(flow: PolicyFlow): PolicyRequest | null {
  for (const step of flow.steps) if (step.kind === 'request') return { role: step.role, action: step.action }
  return null
}

/** The policy among `policies` for `request` (the same role asking for the same action), if any. */
export function policyFor(policies: readonly Policy[], { role, action }: PolicyRequest): Policy | undefined {
  return policies.find(policy => {
    const other = requestOf(policy.flow)
    return other?.role === role && other.action === action
  })
}

/** Why a second policy can't be for `request`, which `policy` already is. */
export function requestTakenMessage({ role, action }: PolicyRequest, policy: Policy): string {
  return (
    `${role} already asks to ${POLICY_ACTIONS[action].toLowerCase()} through the policy "${policy.name}": ` +
    'a role asks for each action through one policy only.'
  )
}
