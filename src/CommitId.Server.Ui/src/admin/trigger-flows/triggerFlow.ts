import { appliesTo, compareScopes, roleLabel, type RoleScope } from '../roles/role.ts'
import {
  TRIGGER_FLOW_ACTION_IDS,
  triggerFlowKind,
  type Flow,
  type RequestAction,
  type TriggerFlowAction,
} from './flow.ts'

// What a trigger flow is, independent of any screen.
//
// A trigger flow has a name, which the admin gives it when saving it, a flow, and the roles connected to it. One created
// for a role, in one repo or globally, also has that role in its request step: it is that role's trigger flow for the
// action (triggerFlowFor). One created from the Trigger Flows page has no role there.

export type TriggerFlow = {
  id: number
  name: string
  flow: Flow
  triggerRoles: readonly TriggerRole[]
  /** Saved, but not ready yet. */
  pending: boolean
}

/** A role connected to a trigger flow, in one place: those who hold it can start the flow. */
export type TriggerRole = { role: string; scope: RoleScope }

/** A trigger flow to create: its name, its roles, and its flow (one findProblems has nothing to say about). */
export type NewTriggerFlow = Pick<TriggerFlow, 'name' | 'flow' | 'triggerRoles'>

/** What a trigger flow is for: a role, in a place, asking for an action. */
export type TriggerFlowRequest = TriggerRole & { action: TriggerFlowAction }

/** The request a flow starts with, or null if no role is connected to it yet. */
export function requestOf(flow: Flow): TriggerFlowRequest | null {
  for (const step of flow.steps) {
    if (step.kind === 'request' && step.role) return { role: step.role, scope: step.scope, action: step.action }
  }
  return null
}

/** The action a flow's request is for, or null if it has no request. */
export function requestActionOf(flow: Flow): RequestAction | null {
  return flow.steps.find(step => step.kind === 'request')?.action ?? null
}

/**
 * The flow a new trigger flow starts as: the request leading straight to Execute. With no request given, it is for both
 * actions until the admin picks otherwise.
 */
export function flowStartingWith(request: TriggerFlowRequest | null): Flow {
  const [requestId, executeId] = [crypto.randomUUID(), crypto.randomUUID()]
  return {
    steps: [
      request ? { id: requestId, kind: 'request', ...request } : { id: requestId, kind: 'request', action: 'both' },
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

/** Does the trigger flow's request apply in this repo? One for a global role always does; one with no role never does. */
export function appliesInRepo(triggerFlow: TriggerFlow, repoName: string): boolean {
  const request = requestOf(triggerFlow.flow)
  return request !== null && appliesTo(request.scope, repoName)
}

/** The trigger flow for a request, as links and messages name it: "Git Commit Trigger Flow for developer (a)". */
export function triggerFlowLabel({ role, scope, action }: TriggerFlowRequest): string {
  return `${triggerFlowKind(action)} for ${roleLabel({ name: role, scope })}`
}

/** Sorts trigger flows by role, place, then action. */
export function compareTriggerFlows(a: TriggerFlow, b: TriggerFlow): number {
  const [x, y] = [requestOf(a.flow), requestOf(b.flow)]
  if (!x || !y) return x ? -1 : y ? 1 : a.name.localeCompare(b.name) // those whose request has no role last, by name
  return (
    x.role.localeCompare(y.role) ||
    compareScopes(x.scope, y.scope) ||
    TRIGGER_FLOW_ACTION_IDS.indexOf(x.action) - TRIGGER_FLOW_ACTION_IDS.indexOf(y.action)
  )
}
