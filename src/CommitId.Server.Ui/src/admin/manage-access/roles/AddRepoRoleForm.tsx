import { useId } from 'react'
import { PopoverForm } from '../../../components/Popover.tsx'
import SubmitButton from '../../../components/SubmitButton.tsx'
import TextField from '../../../components/TextField.tsx'
import { useForm } from '../../../hooks/useForm.ts'
import { DEFAULT_REPO_ROLES, validateRepoRoleName } from '../../repos/repo.ts'
import { useAdminAction } from '../../shared/useAdminAction.ts'
import CreateRolesMessage from './CreateRolesMessage.tsx'
import { createRepoRoles, type CreateRoleResult } from './repoRolesApi.ts'

type AddRepoRoleFormProps = {
  repoName: string
  /** Every attempt that ran, so the list can reload if any role now exists. */
  onCreated: (results: CreateRoleResult[]) => void
}

// The Add Role popover: one of the ready-made roles (developer, qa) with a click, or one named here. Stays open
// afterwards, so several can be added in a row.
export default function AddRepoRoleForm({ repoName, onCreated }: AddRepoRoleFormProps) {
  const create = useAdminAction(
    (admin, roles: readonly string[]) => createRepoRoles(admin, repoName, roles),
    { onDone: onCreated },
  )
  const form = useForm({ name: '' }, ({ name }) => ({ name: validateRepoRoleName(name.trim()) }))
  const defaultsLabelId = useId()

  async function addCustom() {
    const fields = form.validated()
    if (!fields) return
    const end = await create.run([fields.name.trim()])
    if (end?.status === 'done' && end.result[0]?.outcome !== 'failed') form.reset() // ready for the next one
  }

  return (
    <PopoverForm
      label="Add role"
      onSubmit={() => void addCustom()}
      result={create.state.status === 'done' && <CreateRolesMessage results={create.state.result} />}
    >
      <div className="field" role="group" aria-labelledby={defaultsLabelId}>
        <span className="field-label" id={defaultsLabelId}>Default roles</span>
        <div className="button-row">
          {DEFAULT_REPO_ROLES.map(role => (
            // aria-disabled, not disabled, for the reason SubmitButton gives; useAction ignores a click meanwhile.
            <button
              key={role}
              className="btn btn-secondary btn-small"
              type="button"
              aria-disabled={create.running}
              aria-label={`Add the ${role} role`}
              onClick={() => void create.run([role])}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      <TextField
        label="Custom role"
        name="role-name"
        placeholder="Role name"
        autoComplete="off"
        spellCheck={false}
        autoFocus
        {...form.field('name')}
        trailing={<SubmitButton busy={create.running} busyLabel="Adding...">Add</SubmitButton>}
      />
    </PopoverForm>
  )
}
