import type { FieldErrors } from '../../../hooks/useForm.ts'
import { needsRole, type PolicyFlow, type Step, type StepKind } from '../policyFlow.ts'

// The Add Step form's fields and rules, apart from the view. No React in here.
//
// Every flow opens with its request in place, which can't be deleted: a policy is for that request (CreatePolicyPage,
// and flowGraph.ts). So what's added is the rest of the flow: approvals, gates once there are approvals to combine,
// and the Execute step. The flow's own rules (what connects to what) are policyFlow.ts's; these only decide what can
// be added next.

/** The kinds of step Add a step adds: every kind but the request, which the flow already has. */
export type AddableKind = Exclude<StepKind, 'request'>

/** Every field the form can show; which apply depends on `kind`. */
export type NewStepFields = {
  kind: AddableKind
  /** For a step made by someone holding a role: the role's name, e.g. "developer". */
  role: string
}

/** The fields Add a step starts with: an approval, the step most flows add first. */
export const FIRST_NEW_STEP: NewStepFields = { kind: 'approval', role: '' }

/** Why the fields don't make a step that can be added to `flow`, field by field. */
export function newStepErrors(fields: NewStepFields, flow: PolicyFlow): FieldErrors<NewStepFields> {
  return {
    kind: unavailableReason(fields.kind, flow),
    role: needsRole(fields.kind) && !fields.role ? 'Choose a role.' : null,
  }
}

/** Why a step of `kind` can't be added to `flow` yet, e.g. "Needs 2+ approvals"; null if it can. */
export function unavailableReason(kind: AddableKind, flow: PolicyFlow): string | null {
  const approvals = flow.steps.filter(step => step.kind === 'approval').length
  return (kind === 'and' || kind === 'or') && approvals < 2 ? 'Needs 2+ approvals' : null
}

/** The step the fields describe, taking only the fields its kind uses. Expects fields newStepErrors accepts. */
export function stepFromFields({ kind, role }: NewStepFields): Step {
  return needsRole(kind) ? { kind, role } : { kind }
}
