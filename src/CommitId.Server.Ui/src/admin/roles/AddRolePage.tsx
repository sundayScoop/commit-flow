import type { FormEvent } from 'react'
import { useHttpClient } from '../../api/useHttpClient.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import RadioCards, { type RadioCard } from '../../components/RadioCards.tsx'
import SubmitButton from '../../components/SubmitButton.tsx'
import TextField from '../../components/TextField.tsx'
import { useForm } from '../../hooks/useForm.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminAction } from '../shared/useAdminAction.ts'
import { descriptionPlaceholder, emptyNewRole, toNewRoles, validateNewRole, type AppliesTo } from './newRole.ts'
import RepoField from './RepoField.tsx'
import type { NewRoles } from './role.ts'
import RolesBackLink from './RolesBackLink.tsx'
import { createRoles } from './rolesApi.ts'
import RoleWritesMessage from './RoleWritesMessage.tsx'

type AddRolePageProps = {
  /** The repo whose Roles tab this was opened from, if any: already picked in the form. */
  fromRepo: string | null
}

// The Add Role page: a role's name, description, and where it applies.
export default function AddRolePage({ fromRepo }: AddRolePageProps) {
  return (
    <main className="page">
      <RolesBackLink fromRepo={fromRepo} />
      <h1>Add role</h1>
      <AddRoleForm fromRepo={fromRepo} />
    </main>
  )
}

const APPLIES_TO_OPTIONS: readonly RadioCard<AppliesTo>[] = [
  { value: 'repo', title: 'Specific repositories', description: 'Access only in the repos you pick.' },
  { value: 'global', title: 'All repositories', badge: 'Broad access', description: 'Every repo, including ones connected later.' },
]

function AddRoleForm({ fromRepo }: AddRolePageProps) {
  const form = useForm(emptyNewRole(fromRepo), validateNewRole)
  const server = useHttpClient('')
  const create = useAdminAction((admin, roles: NewRoles) => createRoles(server, admin, roles))

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = form.validated()
    if (!fields) return
    const end = await create.run(toNewRoles(fields))
    // Keep the same repos for the next role: they often come several at a time.
    if (end?.status === 'done' && end.result.every(({ outcome }) => outcome !== 'failed')) {
      form.reset()
      form.set('appliesTo', fields.appliesTo)
      form.set('repos', fields.repos)
    }
  }

  return (
    <form className="page-form" aria-label="Add role" noValidate onSubmit={e => void submit(e)}>
      <TextField
        label="Role name"
        name="role-name"
        placeholder="e.g. release-manager"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        {...form.field('name')}
      />
      <TextField
        label="Description (optional)"
        name="role-description"
        autoComplete="off"
        placeholder={descriptionPlaceholder(form.fields) ?? undefined}
        {...form.field('description')}
      />
      <RadioCards
        label="Where does this role apply?"
        options={APPLIES_TO_OPTIONS}
        value={form.fields.appliesTo}
        onChange={appliesTo => form.set('appliesTo', appliesTo)}
      />
      {form.fields.appliesTo === 'repo' && <RepoField {...form.field('repos')} />}

      <SubmitButton busy={create.running} busyLabel="Adding...">Add role</SubmitButton>
      {create.state.status === 'done' && <RoleWritesMessage writes={create.state.result} />}
      {create.state.status === 'failed' && (
        <ApiErrorMessage
          error={create.state.error}
          action="add the role"
          forbidden={missingRoleMessage('view roles', 'view-realm')}
        />
      )}
    </form>
  )
}
