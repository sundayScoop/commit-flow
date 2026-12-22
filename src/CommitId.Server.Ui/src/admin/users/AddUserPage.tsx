import type { FormEvent } from 'react'
import { createUser, type NewTideCloakUser } from '../../api/tidecloak/users.ts'
import SubmitButton from '../../components/SubmitButton.tsx'
import TextField from '../../components/TextField.tsx'
import { useForm } from '../../hooks/useForm.ts'
import { href } from '../../routing/href.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminAction } from '../shared/useAdminAction.ts'
import WriteOutcomeMessage from '../shared/WriteOutcomeMessage.tsx'
import { EMPTY_NEW_USER, toNewTideCloakUser, validateNewUser } from './newUser.ts'

// The page at /admin-dashboard/users/new, opened from Add User on the Users page: a new user's name, username,
// email and developer email.
export default function AddUserPage() {
  return (
    <main className="page">
      <a className="back-link" href={href('/admin-dashboard/users')}>Back to Users</a>
      <h1>Add user</h1>
      <AddUserForm />
    </main>
  )
}

function AddUserForm() {
  const create = useAdminAction(createUser)
  const form = useForm(EMPTY_NEW_USER, validateNewUser)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = form.validated()
    if (!fields) return
    const end = await create.run(toNewTideCloakUser(fields))
    if (end?.status === 'done') form.reset() // ready for the next one
  }

  // autoComplete off throughout: these describe someone else, not the admin filling the form in.
  return (
    <form className="page-form" aria-label="Add user" noValidate onSubmit={e => void submit(e)}>
      <TextField label="Name" name="name" autoComplete="off" autoFocus {...form.field('name')} />
      <TextField label="Username" name="username" autoComplete="off" autoCapitalize="none" spellCheck={false} {...form.field('username')} />
      <TextField label="Email" name="email" type="email" autoComplete="off" spellCheck={false} {...form.field('email')} />
      <TextField label="Developer Email (optional)" name="developerEmail" type="email" autoComplete="off" spellCheck={false} {...form.field('developerEmail')} />

      <SubmitButton busy={create.running} busyLabel="Adding...">Add user</SubmitButton>
      <WriteOutcomeMessage
        state={create.state}
        applied={(user: NewTideCloakUser) => <>Added {user.username}.</>}
        pending={user => <><strong>Request to add {user.username} sent.</strong> Approve it on the Approvals page to create the user.</>}
        conflict={() => 'A user with that username or email already exists.'}
        failedAction={user => `add ${user.username}`}
        forbidden={missingRoleMessage('add users', 'manage-users')}
      />
    </form>
  )
}
