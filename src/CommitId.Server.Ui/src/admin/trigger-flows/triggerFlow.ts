import { appliesTo, compareScopes, roleLabel, type RoleScope } from '../roles/role.ts'
import { TRIGGER_FLOW_ACTION_IDS, TRIGGER_FLOW_ACTIONS, type TriggerFlowAction, type Flow } from './flow.ts'

// What a trigger flow is, independent of any screen.
//
// A trigger flow belongs to the request that starts it: a role, in one repo or globally, asking for an
// action. Each request has at most one trigger flow, so a trigger flow needs no name.

export type TriggerFlow = {
  id: number
  flow: Flow
  /** Saved, but not ready yet. */
  pending: boolean
}

/** A trigger flow to create: the flow it requires (one findProblems has nothing to say about). */
export type NewTriggerFlow = { flow: Flow }

/** What a trigger flow is for: a role, in a place, asking for an action. */
export type TriggerFlowRequest = { role: string; scope: RoleScope; action: TriggerFlowAction }

/** The request a flow starts with, or null if it has none. */
export function requestOf(flow: Flow): TriggerFlowRequest | null {
  for (const step of flow.steps) {
    if (step.kind === 'request') return { role: step.role, scope: step.scope, action: step.action }
  }
  return null
}

/** The flow a new trigger flow starts as: the request leading straight to Execute. */
export function flowStartingWith(request: TriggerFlowRequest): Flow {
  const [requestId, executeId] = [crypto.randomUUID(), crypto.randomUUID()]
  return {
    steps: [
      { id: requestId, kind: 'request', ...request },
      { id: executeId, kind: 'execute' },
    ],
    links: [{ from: requestId, to: executeId }],
  }
}

/** The trigger flow for a request, if there is one. */
export function triggerFlowFor(
  triggerFlows: readonly TriggerFlow[],
  { role, scope, action }: TriggerFlowRequest,
): TriggerFlow | undefined {
  return triggerFlows.find(triggerFlow => {
    const other = requestOf(triggerFlow.flow)
    return other?.role === role && compareScopes(other.scope, scope) === 0 && other.action === action
  })
}

/** Does the trigger flow apply in this repo? Trigger Flows for global roles always do. */
export function appliesInRepo(triggerFlow: TriggerFlow, repoName: string): boolean {
  const request = requestOf(triggerFlow.flow)
  return request !== null && appliesTo(request.scope, repoName)
}

/** The trigger flow for a request, as links and messages name it: "Git Commit Trigger Flow for developer (a)". */
export function triggerFlowLabel({ role, scope, action }: TriggerFlowRequest): string {
  return `${TRIGGER_FLOW_ACTIONS[action]} for ${roleLabel({ name: role, scope })}`
}

/** Why a second trigger flow can't be for `request`, which another trigger flow already is. */
export function requestTakenMessage(request: TriggerFlowRequest): string {
  return `There is already a ${triggerFlowLabel(request)}: a role asks for each action through one trigger flow only.`
}

/** Sorts trigger flows by role, place, then action. */
export function compareTriggerFlows(a: TriggerFlow, b: TriggerFlow): number {
  const [x, y] = [requestOf(a.flow), requestOf(b.flow)]
  if (!x || !y) return x ? -1 : y ? 1 : 0 // a trigger flow without a request (never saved) last
  return (
    x.role.localeCompare(y.role) ||
    compareScopes(x.scope, y.scope) ||
    TRIGGER_FLOW_ACTION_IDS.indexOf(x.action) - TRIGGER_FLOW_ACTION_IDS.indexOf(y.action)
  )
}
