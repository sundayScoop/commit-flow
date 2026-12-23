import { useState, type FormEvent, type ReactNode } from 'react'
import { useHttpClient } from '../../api/useHttpClient.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import ConfirmModal from '../../components/ConfirmModal.tsx'
import { listText } from '../../components/listText.ts'
import SubmitButton from '../../components/SubmitButton.tsx'
import TextField from '../../components/TextField.tsx'
import { useForm } from '../../hooks/useForm.ts'
import RoleTriggerFlowsSection from '../trigger-flows/RoleTriggerFlowsSection.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminAction } from '../shared/useAdminAction.ts'
import { useAdminLoad } from '../shared/useAdminLoad.ts'
import {
  hasChanges,
  repoChanges,
  reposOf,
  sharedDescription,
  toRoleRepoChanges,
  validatePicks,
  type RepoChanges,
} from './editRole.ts'
import RepoField from './RepoField.tsx'
import { automaticDescriptionExample, validateRoleName, type ExistingRole, type RoleKey } from './role.ts'
import RolesBackLink from './RolesBackLink.tsx'
import { changeRoleRepos, deleteRoles, getRole, type RoleRepoChanges, type RoleWrite } from './rolesApi.ts'
import RoleWritesMessage from './RoleWritesMessage.tsx'

// The Edit Role page: change the repos a role is in, delete it, or manage its trigger flows.
export default function EditRolePage({ role }: { role: RoleKey }) {
  return (
    <main className="page">
      <RolesBackLink />
      <h1>Edit role</h1>
      {validateRoleName(role.name) === null
        ? <EditRole role={role} />
        : <p className="message">There's no role called "{role.name}".</p>}
    </main>
  )
}

// Loads the role, and reloads it after each save or delete.
function EditRole({ role }: { role: RoleKey }) {
  const server = useHttpClient('')
  const current = useAdminLoad((admin, signal) => getRole(admin, role, signal))
  const [writes, setWrites] = useState<RoleWrite[] | null>(null)
  function onWritten(result: RoleWrite[]) {
    setWrites(result)
    current.reload()
  }
  const save = useAdminAction(
    (admin, changes: RoleRepoChanges) => changeRoleRepos(server, admin, changes),
    { onDone: onWritten },
  )
  const remove = useAdminAction(deleteRoles, { onDone: onWritten })

  const { state } = current
  const result = writes && <RoleWritesMessage writes={writes} />

  if (state.status === 'loaded' && state.data.length > 0) {
    const roles = state.data
    return (
      <>
        <EditRoleForm
          role={role}
          current={roles}
          saving={save.running}
          deleting={remove.running}
          onSave={changes => void save.run(toRoleRepoChanges(role.name, roles, changes))}
          onDelete={() => void remove.run(roles)}
          result={result}
        />
        <RoleTriggerFlowsSection role={role.name} scopes={roles.map(({ scope }) => scope)} />
      </>
    )
  }
  return (
    <>
      {state.status === 'loading' && <p className="message">Loading the role...</p>}
      {state.status === 'failed' && (
        <ApiErrorMessage error={state.error} action={`load ${role.name}`} forbidden={missingRoleMessage('view roles', 'view-realm')} />
      )}
      {state.status === 'loaded' && <p className="message">{noRoleText(role)}</p>}
      {result}
    </>
  )
}

type EditRoleFormProps = {
  role: RoleKey
  /** The realm roles behind the role, as TideCloak has them now. */
  current: ExistingRole[]
  saving: boolean
  deleting: boolean
  /** Confirmed: put the role in these repos and take it out of those. */
  onSave: (changes: RepoChanges) => void
  /** Confirmed: delete the role, everywhere it is. */
  onDelete: () => void
  /** How the last save or delete went. */
  result: ReactNode
}

// The role's details and repos, with Save and Delete, which both ask first.
function EditRoleForm({ role, current, saving, deleting, onSave, onDelete, result }: EditRoleFormProps) {
  const form = useForm<{ repos: readonly string[] }>({ repos: reposOf(current) }, ({ repos }) => ({ repos: validatePicks(repos) }))
  const [asking, setAsking] = useState<'save' | 'delete' | null>(null)
  const [nothingToSave, setNothingToSave] = useState(false)
  const changes = repoChanges(current, form.fields.repos)

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!form.validated()) return
    if (hasChanges(changes)) setAsking('save')
    else setNothingToSave(true)
  }

  return (
    <form className="page-form" aria-label="Edit role" noValidate onSubmit={submit}>
      <TextField label="Role name" name="role-name" value={role.name} readOnly />
      <TextField
        label="Description"
        name="role-description"
        value={sharedDescription(current)}
        placeholder={automaticDescriptionExample(role.name, current.map(({ scope }) => scope)) ?? undefined}
        readOnly
      />
      {role.kind === 'repo' && (
        <RepoField
          {...form.field('repos')}
          onChange={repos => {
            form.set('repos', repos)
            setNothingToSave(false)
          }}
        />
      )}

      <div className="form-actions">
        {role.kind === 'repo' && <SubmitButton busy={saving} busyLabel="Saving...">Save changes</SubmitButton>}
        <button
          className="btn btn-secondary"
          type="button"
          aria-haspopup="dialog"
          aria-disabled={deleting}
          onClick={() => {
            if (!deleting) setAsking('delete')
          }}
        >
          {deleting ? 'Deleting...' : 'Delete role'}
        </button>
      </div>
      {nothingToSave && <p className="message" role="status">No changes to save.</p>}
      {result}

      {asking === 'save' && (
        <ConfirmModal
          title={`Save changes to ${role.name}?`}
          question={saveQuestion(role.name, changes)}
          confirmLabel="Save changes"
          onConfirm={() => onSave(changes)}
          onClose={() => setAsking(null)}
        />
      )}
      {asking === 'delete' && (
        <ConfirmModal
          title={`Delete ${role.name}?`}
          question={deleteQuestion(role, current)}
          confirmLabel="Delete role"
          tone="danger"
          onConfirm={onDelete}
          onClose={() => setAsking(null)}
        />
      )}
    </form>
  )
}

// e.g. "Adds developer to c and d. Deletes it from b: anyone who has it there loses it."
function saveQuestion(name: string, { add, remove }: RepoChanges): string {
  const adds = add.length > 0 ? `Adds ${name} to ${listText(add)}.` : ''
  const removed = reposOf(remove)
  const deletes = removed.length > 0
    ? `Deletes ${add.length > 0 ? 'it' : name} from ${listText(removed)}: anyone who has it there loses it.`
    : ''
  return [adds, deletes].filter(Boolean).join(' ')
}

function deleteQuestion(role: RoleKey, current: readonly ExistingRole[]): string {
  return role.kind === 'repo'
    ? `This deletes ${role.name} from every repo it's in: ${listText(reposOf(current))}. Anyone who has it loses it. It can't be undone.`
    : `This deletes the global ${role.name} role. Anyone who has it loses it, in every repo. It can't be undone.`
}

function noRoleText({ name, kind }: RoleKey): string {
  return kind === 'repo' ? `There's no ${name} role in any repo.` : `There's no global ${name} role.`
}
