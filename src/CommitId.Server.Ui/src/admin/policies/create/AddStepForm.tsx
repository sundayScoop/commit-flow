import { useId, type FormEvent } from 'react'
import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import SelectField, { type SelectOption } from '../../../components/SelectField.tsx'
import type { PagedSearch } from '../../../hooks/usePagedSearch.ts'
import { useForm } from '../../../hooks/useForm.ts'
import { missingRoleMessage } from '../../shared/missingRoleMessage.ts'
import {
  needsRole,
  POLICY_ACTION_IDS,
  POLICY_ACTIONS,
  STEP_KINDS,
  type PolicyAction,
  type PolicyFlow,
  type Step,
} from '../policyFlow.ts'
import type { Policy } from '../policy.ts'
import { EMPTY_NEW_STEP, newStepErrors, stepFromFields, unavailableReason } from './newStep.ts'
import StepKindPicker from './StepKindPicker.tsx'
import { STEP_OPTIONS } from './stepOptions.ts'

type AddStepFormProps = {
  /** The roles, which steps made by a role are picked from. */
  roles: PagedSearch<string>
  /** The flow so far, which decides what can be added next (newStep.ts). */
  flow: PolicyFlow
  /** The other policies: a role that requests through one can't make this one's request. */
  policies: readonly Policy[]
  onAdd: (step: Step) => void
}

const ACTION_OPTIONS: readonly SelectOption<PolicyAction>[] = POLICY_ACTION_IDS.map(action => ({ value: action, label: POLICY_ACTIONS[action] }))

// Beside the diagram: pick a kind of step from the cards (StepKindPicker), and whatever it needs (the role that makes
// it, and for a request the action it asks for), and add it. Stays on the same kind afterwards, as steps often come
// in runs (several approvals).
export default function AddStepForm({ roles, flow, policies, onAdd }: AddStepFormProps) {
  const form = useForm(EMPTY_NEW_STEP, fields => newStepErrors(fields, { flow, policies }))
  const headingId = useId()
  const { kind } = form.fields

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = form.validated()
    if (!fields) return
    onAdd(stepFromFields(fields))
    form.reset()
    // A flow has one request, so after it the next step is most likely an approval.
    form.set('kind', fields.kind === 'request' ? 'approval' : fields.kind)
  }

  return (
    <form className="flow-panel" aria-labelledby={headingId} noValidate onSubmit={add}>
      <h2 id={headingId} className="flow-panel-title">Add a step</h2>
      <StepKindPicker unavailableReason={each => unavailableReason(each, flow)} {...form.field('kind')} />
      <div className="step-form-details">
        {needsRole(kind) && (
          <RoleField label={STEP_KINDS[kind].roleLabel ?? 'Role'} roles={roles} {...form.field('role')} />
        )}
        {kind === 'request' && <SelectField label="Asks to execute" options={ACTION_OPTIONS} {...form.field('action')} />}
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
