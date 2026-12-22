import { isGate, type PolicyFlow, type RoleStepKind, type StepKind } from '../policyFlow.ts'

// What can be added to a flow next, apart from the view. No React in here.
//
// Every flow opens with its request in place, which can't be deleted: a policy is for that request (CreatePolicyPage,
// and flowGraph.ts). So what's added is the rest of the flow: approvals, gates once there are approvals to combine,
// and the one Execute step, if it was deleted. The flow's own rules (what connects to what) are policyFlow.ts's.

/** The kinds of step Add a step adds: every kind but the request, which the flow already has. */
export type AddableKind = Exclude<StepKind, 'request'>

/** Those of them made by someone holding a role, which has to be chosen first. */
export type AddableRoleKind = Extract<AddableKind, RoleStepKind>

/** Can a step of `kind` be added to `flow` as it is? A gate needs two approvals to combine, and there's one Execute. */
export function canAdd(kind: AddableKind, flow: PolicyFlow): boolean {
  if (kind === 'execute') return !flow.steps.some(step => step.kind === 'execute')
  if (isGate(kind)) return flow.steps.filter(step => step.kind === 'approval').length >= 2
  return true
}
