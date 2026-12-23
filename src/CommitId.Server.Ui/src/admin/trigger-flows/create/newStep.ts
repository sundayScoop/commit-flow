import type { Flow, RoleStepKind, StepKind } from '../flow.ts'

// Which steps can be added to a flow next. The request is always there already.

/** The kinds of step Add a step adds: every kind but the request, which the flow already has. */
export type AddableKind = Exclude<StepKind, 'request'>

/** Those of them made by someone holding a role, which has to be chosen first. */
export type AddableRoleKind = Extract<AddableKind, RoleStepKind>

/** Can this kind of step be added now? There is only ever one Execute. */
export function canAdd(kind: AddableKind, flow: Flow): boolean {
  return kind !== 'execute' || !flow.steps.some(step => step.kind === 'execute')
}
