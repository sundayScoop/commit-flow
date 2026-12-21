import { useId, type FormEvent } from 'react'
import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import SelectField from '../../../components/SelectField.tsx'
import type { PagedSearch } from '../../../hooks/usePagedSearch.ts'
import { useForm } from '../../../hooks/useForm.ts'
import { missingRoleMessage } from '../../shared/missingRoleMessage.ts'
import { needsRole, STEP_KINDS, type PolicyFlow, type Step } from '../policyFlow.ts'
import { FIRST_NEW_STEP, newStepErrors, stepFromFields, unavailableReason } from './newStep.ts'
import StepKindPicker from './StepKindPicker.tsx'
import { STEP_OPTIONS } from './stepOptions.ts'

type AddStepFormProps = {
  /** The roles, which steps made by a role are picked from. */
  roles: PagedSearch<string>
  /** The flow so far, which decides what can be added next (newStep.ts). */
  flow: PolicyFlow
  onAdd: (step: Step) => void
}

// Beside the diagram: pick a kind of step from the cards (StepKindPicker), and the role that makes it if it needs
// one, and add it. Stays on the same kind afterwards, as steps often come in runs (several approvals).
export default function AddStepForm({ roles, flow, onAdd }: AddStepFormProps) {
  const form = useForm(FIRST_NEW_STEP, fields => newStepErrors(fields, flow))
  const headingId = useId()
  const { kind } = form.fields

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = form.validated()
    if (!fields) return
    onAdd(stepFromFields(fields))
    form.reset()
    form.set('kind', fields.kind)
  }

  return (
    <form className="flow-panel" aria-labelledby={headingId} noValidate onSubmit={add}>
      <h2 id={headingId} className="flow-panel-title">Add a step</h2>
      <StepKindPicker unavailableReason={each => unavailableReason(each, flow)} {...form.field('kind')} />
      <div className="step-form-details">
        {needsRole(kind) && (
          <RoleField label={STEP_KINDS[kind].roleLabel ?? 'Role'} roles={roles} {...form.field('role')} />
        )}
        <button className="btn btn-primary" type="submit">{STEP_OPTIONS[kind].addLabel}</button>
      </div>
    </form>
  )
}

type RoleFieldProps = {
  label: string
  roles: PagedSearch<string>
  value: string
  onChange: (role: string) => void
  error: string | null
}

// A dropdown of the role names, or why there isn't one: still loading, the list failed, or there are none.
function RoleField({ label, roles, value, onChange, error }: RoleFieldProps) {
  const { state, shown } = roles
  if (state.status === 'failed') {
    return <ApiErrorMessage error={state.error} action="list roles" forbidden={missingRoleMessage('list roles', 'view-realm')} />
  }
  if (!shown) {
    return <SelectField label={label} value="" options={[{ value: '', label: 'Loading roles...' }]} onChange={() => {}} disabled />
  }
  if (shown.page.items.length === 0) {
    return <p className="message">There are no roles yet.</p>
  }

  const options = [{ value: '', label: 'Choose a role' }, ...shown.page.items.map(name => ({ value: name, label: name }))]
  return <SelectField label={label} options={options} value={value} onChange={onChange} error={error} />
}
