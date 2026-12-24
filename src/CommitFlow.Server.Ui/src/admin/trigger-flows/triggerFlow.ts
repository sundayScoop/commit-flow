import { appliesTo, compareScopes, type RoleScope } from '../roles/role.ts'
import {
  TRIGGER_FLOW_ACTION_IDS,
  type Flow,
  type RequestAction,
  type TriggerFlowAction,
} from './flow.ts'

// What a trigger flow is, independent of any screen.
//
// A trigger flow has a name, which the admin gives it when saving it, a flow, and the roles connected to it. Older ones
// may have been created for a role, in one repo or globally, and also have that role in their request step.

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

/** The request a flow starts with, or null if it names no role: only older flows, created for a role, do. */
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
 * The flow a new trigger flow starts as: the request leading straight to Execute. It is for both actions until the admin
 * picks otherwise.
 */
export function newFlow(): Flow {
  const [requestId, executeId] = [crypto.randomUUID(), crypto.randomUUID()]
  return {
    steps: [
      { id: requestId, kind: 'request', action: 'both' },
      { id: executeId, kind: 'execute' },
    ],
    links: [{ from: requestId, to: executeId }],
  }
}

/** The connected roles that apply in this repo: its own, and the global ones. */
export function rolesInRepo({ triggerRoles }: Pick<TriggerFlow, 'triggerRoles'>, repoName: string): TriggerRole[] {
  return triggerRoles.filter(({ scope }) => appliesTo(scope, repoName))
}

/** Can someone start the trigger flow through a role that applies in this repo? */
export function appliesInRepo(triggerFlow: Pick<TriggerFlow, 'triggerRoles'>, repoName: string): boolean {
  return rolesInRepo(triggerFlow, repoName).length > 0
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
