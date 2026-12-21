import type { FieldErrors } from '../../../hooks/useForm.ts'
import { policyFor, requestTakenMessage, type Policy } from '../policy.ts'
import { needsRole, type PolicyAction, type PolicyFlow, type Step, type StepKind } from '../policyFlow.ts'

// The Add Step form's fields and rules, apart from the view. No React in here.
//
// Steps are added in the order a flow runs: the request first, then approvals and the Execute step that need it,
// and gates once there are approvals to combine. The flow's own rules (what connects to what) are policyFlow.ts's;
// these only decide what can be added next.

/** Every field the form can show; which apply depends on `kind`. */
export type NewStepFields = {
  kind: StepKind
  /** For a step made by someone holding a role: the role's name, e.g. "developer". */
  role: string
  /** For a request: the action its role asks for. */
  action: PolicyAction
}

export const EMPTY_NEW_STEP: NewStepFields = { kind: 'request', role: '', action: 'sign-commit' }

/** Where the step would go: the flow so far, and the other policies. */
export type NewStepContext = { flow: PolicyFlow; policies: readonly Policy[] }

/** Why the fields don't make a step that can be added, field by field. */
export function newStepErrors(fields: NewStepFields, { flow, policies }: NewStepContext): FieldErrors<NewStepFields> {
  return {
    kind: unavailableReason(fields.kind, flow),
    role: roleError(fields, policies),
  }
}

/** Why a step of `kind` can't be added to `flow` yet, e.g. "Add a request first"; null if it can. */
export function unavailableReason(kind: StepKind, flow: PolicyFlow): string | null {
  const count = (of: StepKind) => flow.steps.filter(step => step.kind === of).length
  switch (kind) {
    case 'request':
      return count('request') > 0 ? 'This flow has its request already' : null
    case 'approval':
    case 'execute':
      return count('request') === 0 ? 'Add a request first' : null
    case 'and':
    case 'or':
      return count('approval') < 2 ? 'Needs 2+ approvals' : null
  }
}

// A request's role is also refused when that role asks for the same action through another policy already.
function roleError({ kind, role, action }: NewStepFields, policies: readonly Policy[]): string | null {
  if (!needsRole(kind)) return null
  if (!role) return 'Choose a role.'
  const taken = kind === 'request' ? policyFor(policies, { role, action }) : undefined
  return taken ? requestTakenMessage({ role, action }, taken) : null
}

/** The step the fields describe, taking only the fields its kind uses. Expects fields newStepErrors accepts. */
export function stepFromFields({ kind, role, action }: NewStepFields): Step {
  if (kind === 'request') return { kind, role, action }
  if (needsRole(kind)) return { kind, role }
  return { kind }
}
