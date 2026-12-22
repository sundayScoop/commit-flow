import { isGate, type PolicyFlow, type RoleStepKind, type StepKind } from '../policyFlow.ts'

// Which steps can be added to a flow next. The request is always there already.

/** The kinds of step Add a step adds: every kind but the request, which the flow already has. */
export type AddableKind = Exclude<StepKind, 'request'>

/** Those of them made by someone holding a role, which has to be chosen first. */
export type AddableRoleKind = Extract<AddableKind, RoleStepKind>

/** Can this kind of step be added now? A gate needs approvals to combine, and there is only one Execute. */
export function canAdd(kind: AddableKind, flow: PolicyFlow): boolean {
  if (kind === 'execute') return !flow.steps.some(step => step.kind === 'execute')
  if (isGate(kind)) return flow.steps.filter(step => step.kind === 'approval').length >= 2
  return true
}
