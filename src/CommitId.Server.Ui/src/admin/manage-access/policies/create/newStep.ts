import type { FieldErrors } from '../../../../hooks/useForm.ts'
import { policyRequestedBy, requesterTakenMessage, type Policy } from '../policy.ts'
import { needsRole, type PolicyAction, type Step, type StepKind } from '../policyFlow.ts'

// The Add Step form's fields and rules, apart from the view. No React in here.

/** Every field the form can show; which apply depends on `kind`. */
export type NewStepFields = {
  kind: StepKind
  /** For a step made by someone holding a repo role: a role within the repo, e.g. "developer". */
  role: string
  /** For an action. */
  action: PolicyAction
}

export const EMPTY_NEW_STEP: NewStepFields = { kind: 'request', role: '', action: 'sign-commit' }

/** Where the step would go: whether the flow has its request, and the repo's other policies. */
export type NewStepContext = { hasRequest: boolean; policies: readonly Policy[] }

/** Why the fields don't make a step that can be added, field by field. */
export function newStepErrors(fields: NewStepFields, { hasRequest, policies }: NewStepContext): FieldErrors<NewStepFields> {
  return {
    kind: fields.kind === 'request' && hasRequest ? 'This flow has its request already: a flow has exactly one.' : null,
    role: roleError(fields, policies),
  }
}

function roleError({ kind, role }: NewStepFields, policies: readonly Policy[]): string | null {
  if (!needsRole(kind)) return null
  if (!role) return 'Choose a role.'
  const taken = kind === 'request' ? policyRequestedBy(policies, role) : undefined
  return taken ? requesterTakenMessage(role, taken) : null
}

/** The step the fields describe, taking only the fields its kind uses. Expects fields newStepErrors accepts. */
export function stepFromFields({ kind, role, action }: NewStepFields): Step {
  if (needsRole(kind)) return { kind, role }
  if (kind === 'action') return { kind, action }
  return { kind }
}
