import { appliesTo, compareScopes, roleLabel, type RoleScope } from '../roles/role.ts'
import { POLICY_ACTION_IDS, POLICY_ACTIONS, type PolicyAction, type PolicyFlow } from './policyFlow.ts'

// What a policy is, independent of any screen.
//
// A policy is a flow, and belongs to the request that starts it: a role, in one repo or globally, asking for an
// action. Each request has at most one policy, so a policy needs no name.

export type Policy = {
  id: number
  flow: PolicyFlow
  /** Saved, but not ready yet. */
  pending: boolean
}

/** A policy to create: the flow it requires (one findProblems has nothing to say about). */
export type NewPolicy = { flow: PolicyFlow }

/** What a policy is for: a role, in a place, asking for an action. */
export type PolicyRequest = { role: string; scope: RoleScope; action: PolicyAction }

/** The request a flow starts with, or null if it has none. */
export function requestOf(flow: PolicyFlow): PolicyRequest | null {
  for (const step of flow.steps) {
    if (step.kind === 'request') return { role: step.role, scope: step.scope, action: step.action }
  }
  return null
}

/** The flow a new policy starts as: the request leading straight to Execute. */
export function flowStartingWith(request: PolicyRequest): PolicyFlow {
  const [requestId, executeId] = [crypto.randomUUID(), crypto.randomUUID()]
  return {
    steps: [
      { id: requestId, kind: 'request', ...request },
      { id: executeId, kind: 'execute' },
    ],
    links: [{ from: requestId, to: executeId, input: 'request' }],
  }
}

/** The policy for a request, if there is one. */
export function policyFor(policies: readonly Policy[], { role, scope, action }: PolicyRequest): Policy | undefined {
  return policies.find(policy => {
    const other = requestOf(policy.flow)
    return other?.role === role && compareScopes(other.scope, scope) === 0 && other.action === action
  })
}

/** Does the policy apply in this repo? Policies for global roles always do. */
export function appliesInRepo(policy: Policy, repoName: string): boolean {
  const request = requestOf(policy.flow)
  return request !== null && appliesTo(request.scope, repoName)
}

/** The policy for a request, as links and messages name it: "Git Commit Policy for developer (a)". */
export function policyLabel({ role, scope, action }: PolicyRequest): string {
  return `${POLICY_ACTIONS[action]} for ${roleLabel({ name: role, scope })}`
}

/** Why a second policy can't be for `request`, which another policy already is. */
export function requestTakenMessage(request: PolicyRequest): string {
  return `There is already a ${policyLabel(request)}: a role asks for each action through one policy only.`
}

/** Sorts policies by role, place, then action. */
export function comparePolicies(a: Policy, b: Policy): number {
  const [x, y] = [requestOf(a.flow), requestOf(b.flow)]
  if (!x || !y) return x ? -1 : y ? 1 : 0 // a policy without a request (never saved) last
  return (
    x.role.localeCompare(y.role) ||
    compareScopes(x.scope, y.scope) ||
    POLICY_ACTION_IDS.indexOf(x.action) - POLICY_ACTION_IDS.indexOf(y.action)
  )
}
