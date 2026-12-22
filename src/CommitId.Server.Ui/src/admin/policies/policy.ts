import { appliesTo, compareScopes, roleLabel, type RoleScope } from '../roles/role.ts'
import { POLICY_ACTION_IDS, POLICY_ACTIONS, type PolicyAction, type PolicyFlow } from './policyFlow.ts'

// What a policy is in this app, independent of any screen. No React and no network in here.
//
// A policy belongs to the request its flow starts with: someone holding a role, in one repo or globally, asking for an
// action. When someone holding that role there asks for that action, the policy's flow is what has to happen. So
// developer in repo a and developer in repo b each have their own policies. A role in one place asks for each action
// through one policy at most, or it would be unclear which applies, and a policy needs no name: it is known by its
// request.

export type Policy = { id: string; flow: PolicyFlow }

/** A policy to create: the flow it requires (one findProblems has nothing to say about). */
export type NewPolicy = { flow: PolicyFlow }

/**
 * What a policy is for: a role, where it applies, asking for an action, e.g. developer in repo a asking to sign a git
 * commit.
 */
export type PolicyRequest = { role: string; scope: RoleScope; action: PolicyAction }

/** The flow's request: the role that makes it, where, and the action it asks for; null for a flow without one. */
export function requestOf(flow: PolicyFlow): PolicyRequest | null {
  for (const step of flow.steps) {
    if (step.kind === 'request') return { role: step.role, scope: step.scope, action: step.action }
  }
  return null
}

/** The flow a new policy for `request` starts as: the request leading straight to Execute, with no approval. */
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

/** The policy among `policies` for `request` (the same role, in the same place, asking for the same action), if any. */
export function policyFor(policies: readonly Policy[], { role, scope, action }: PolicyRequest): Policy | undefined {
  return policies.find(policy => {
    const other = requestOf(policy.flow)
    return other?.role === role && compareScopes(other.scope, scope) === 0 && other.action === action
  })
}

/** Does the policy apply to requests in this repo? One for a role within it does, and one for a global role. */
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

/** For sorting policies by their request: by role name, where it applies, then action (in POLICY_ACTION_IDS' order). */
export function comparePolicies(a: Policy, b: Policy): number {
  const [x, y] = [requestOf(a.flow), requestOf(b.flow)]
  if (!x || !y) return x ? -1 : y ? 1 : 0 // a policy without a request (never saved) last
  return (
    x.role.localeCompare(y.role) ||
    compareScopes(x.scope, y.scope) ||
    POLICY_ACTION_IDS.indexOf(x.action) - POLICY_ACTION_IDS.indexOf(y.action)
  )
}
