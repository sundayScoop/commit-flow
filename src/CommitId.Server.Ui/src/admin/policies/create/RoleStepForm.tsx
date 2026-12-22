import { useState, type FormEvent } from 'react'
import LineIcon from '../../../components/LineIcon.tsx'
import type { LoadState } from '../../../hooks/useLoad.ts'
import type { NamedRole } from '../../roles/role.ts'
import { STEP_KINDS, type Step } from '../policyFlow.ts'
import type { AddableRoleKind } from './newStep.ts'
import RoleField from './RoleField.tsx'
import StepSummary from './StepSummary.tsx'

type RoleStepFormProps = {
  /** The kind of step being set up. */
  kind: AddableRoleKind
  roles: LoadState<NamedRole[]>
  onAdd: (step: Step) => void
  /** Back to every kind of step, adding none. */
  onBack: () => void
}

// Sets up a step made by someone holding a role, in place of the buttons in Add a step (AddStepPanel): which role, then,
// once one is picked, the button that adds it.
export default function RoleStepForm({ kind, roles, onAdd, onBack }: RoleStepFormProps) {
  const [role, setRole] = useState('')
  const { label, roleLabel = 'Role' } = STEP_KINDS[kind]
  const addLabel = `Add ${label.toLowerCase()} step`

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (role) onAdd({ kind, role })
  }

  return (
    <form className="flow-panel" aria-label={addLabel} noValidate onSubmit={add}>
      <button className="link-button step-back" type="button" onClick={onBack}>
        <LineIcon path="M15 6l-6 6 6 6" />
        All steps
      </button>
      <div className={`step-card is-picked step-kind-${kind}`}>
        <StepSummary kind={kind} />
      </div>
      <RoleField label={roleLabel} roles={roles} value={role} onChange={setRole} autoFocus />
      {role && <button className="btn btn-primary" type="submit">{addLabel}</button>}
    </form>
  )
}
