import type { PolicyFlow } from './policyFlow.ts'

// What a policy is in this app, independent of any screen. No React and no network in here.
//
// A policy belongs to the role that makes its request: when someone holding that role asks for an action, the
// policy's flow is what has to happen. So a role requests through one policy at most in a repo, or it would be
// unclear which applies.

export type Policy = {
  id: string
  /** The repository it belongs to. */
  repoName: string
  /** The name people see and type. */
  name: string
  flow: PolicyFlow
}

/** A policy to create: its name and the flow it requires (one findProblems has nothing to say about). */
export type NewPolicy = { name: string; flow: PolicyFlow }

/** Why `name` is not a usable policy name, or null if it is. Expects a trimmed name. */
export function validatePolicyName(name: string): string | null {
  return name ? null : 'Enter a policy name.'
}

/** The role that makes the flow's request, e.g. "developer"; null for a flow without one. */
export function requesterOf(flow: PolicyFlow): string | null {
  for (const step of flow.steps) if (step.kind === 'request') return step.role
  return null
}

/** The policy among `policies` (one repo's) that `role` requests through, if any. */
export function policyRequestedBy(policies: readonly Policy[], role: string): Policy | undefined {
  return policies.find(policy => requesterOf(policy.flow) === role)
}

/** Why a second policy can't be requested by `role`, which `policy` already is. */
export function requesterTakenMessage(role: string, policy: Policy): string {
  return `${role} already requests through the policy "${policy.name}": a role requests through one policy only.`
}
