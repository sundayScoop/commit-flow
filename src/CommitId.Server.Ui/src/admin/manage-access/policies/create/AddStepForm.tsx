import { useId, type FormEvent } from 'react'
import ApiErrorMessage from '../../../../components/ApiErrorMessage.tsx'
import SelectField, { type SelectOption } from '../../../../components/SelectField.tsx'
import type { PagedSearch } from '../../../../hooks/usePagedSearch.ts'
import { useForm } from '../../../../hooks/useForm.ts'
import type { RepoRole } from '../../../repos/repo.ts'
import { missingRoleMessage } from '../../../shared/missingRoleMessage.ts'
import { manageAccessHref } from '../../manageAccessHref.ts'
import {
  needsRole,
  POLICY_ACTION_IDS,
  POLICY_ACTIONS,
  STEP_KIND_IDS,
  STEP_KINDS,
  type PolicyAction,
  type Step,
  type StepKind,
} from '../policyFlow.ts'
import type { Policy } from '../policy.ts'
import { EMPTY_NEW_STEP, newStepErrors, stepFromFields } from './newStep.ts'

type AddStepFormProps = {
  repoName: string
  /** The repo's roles, which steps made by a role are picked from. */
  roles: PagedSearch<RepoRole>
  /** The flow has its request, so another can't be added. */
  hasRequest: boolean
  /** The repo's other policies: a role that requests through one can't make this one's request. */
  policies: readonly Policy[]
  onAdd: (step: Step) => void
}

const KIND_OPTIONS: readonly SelectOption<StepKind>[] = STEP_KIND_IDS.map(kind => ({ value: kind, label: STEP_KINDS[kind].label }))
const ACTION_OPTIONS: readonly SelectOption<PolicyAction>[] = POLICY_ACTION_IDS.map(action => ({ value: action, label: POLICY_ACTIONS[action] }))

// Beside the diagram: pick a kind of step, and whatever it needs (the role that makes it, or which action), and add
// it. Stays filled in with the same kind afterwards, as steps often come in runs (several approvals).
export default function AddStepForm({ repoName, roles, hasRequest, policies, onAdd }: AddStepFormProps) {
  const form = useForm(EMPTY_NEW_STEP, fields => newStepErrors(fields, { hasRequest, policies }))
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
      <h3 id={headingId} className="flow-panel-title">Add a step</h3>
      <SelectField label="Step" options={KIND_OPTIONS} {...form.field('kind')} />
      {needsRole(kind) && (
        <RoleField label={STEP_KINDS[kind].roleLabel ?? 'Role'} repoName={repoName} roles={roles} {...form.field('role')} />
      )}
      {kind === 'action' && <SelectField label="Action" options={ACTION_OPTIONS} {...form.field('action')} />}
      <button className="btn btn-primary" type="submit">Add step</button>
    </form>
  )
}

type RoleFieldProps = {
  label: string
  repoName: string
  roles: PagedSearch<RepoRole>
  value: string
  onChange: (role: string) => void
  error: string | null
}

// A dropdown of the repo's roles, or why there isn't one: still loading, the list failed, or the repo has none.
function RoleField({ label, repoName, roles, value, onChange, error }: RoleFieldProps) {
  const { state, shown } = roles
  if (state.status === 'failed') {
    return <ApiErrorMessage error={state.error} action="list the repo's roles" forbidden={missingRoleMessage('list roles', 'view-realm')} />
  }
  if (!shown) {
    return <SelectField label={label} value="" options={[{ value: '', label: 'Loading roles...' }]} onChange={() => {}} disabled />
  }
  if (shown.page.items.length === 0) {
    return (
      <p className="message">
        {repoName} has no roles yet. <a href={manageAccessHref(repoName, 'roles')}>Add roles</a> to pick who makes this step.
      </p>
    )
  }

  const options = [{ value: '', label: 'Choose a role' }, ...shown.page.items.map(role => ({ value: role.name, label: role.name }))]
  return <SelectField label={label} options={options} value={value} onChange={onChange} error={error} />
}
