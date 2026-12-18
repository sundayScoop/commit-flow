import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { createUser, type NewTideCloakUser } from '../../api/tidecloak/users.ts'
import { PopoverForm } from '../../components/Popover.tsx'
import SelectField from '../../components/SelectField.tsx'
import SubmitButton from '../../components/SubmitButton.tsx'
import TextField from '../../components/TextField.tsx'
import { useForm } from '../../hooks/useForm.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminAction } from '../shared/useAdminAction.ts'
import WriteOutcomeMessage from '../shared/WriteOutcomeMessage.tsx'
import { EMPTY_NEW_USER, toNewTideCloakUser, USER_STATUS_OPTIONS, validateNewUser } from './newUser.ts'

// The Add User popover. Stays open afterwards, so several can be added in a row.
export default function AddUserForm({ onAdded }: { onAdded: (outcome: WriteOutcome) => void }) {
  const create = useAdminAction(createUser, { onDone: onAdded })
  const form = useForm(EMPTY_NEW_USER, validateNewUser)

  async function add() {
    const fields = form.validated()
    if (!fields) return
    const end = await create.run(toNewTideCloakUser(fields))
    if (end?.status === 'done') form.reset() // ready for the next one
  }

  // autoComplete off throughout: these describe someone else, not the admin filling the form in.
  return (
    <PopoverForm
      label="Add user"
      onSubmit={() => void add()}
      result={
        <WriteOutcomeMessage
          state={create.state}
          applied={(user: NewTideCloakUser) => <>Added {user.username}.</>}
          pending={user => <><strong>Request to add {user.username} sent.</strong> Approve it on the Approvals page to create the user.</>}
          conflict={() => 'A user with that username or email already exists.'}
          failedAction={user => `add ${user.username}`}
          forbidden={missingRoleMessage('add users', 'manage-users')}
        />
      }
    >
      <TextField label="Name" name="name" autoComplete="off" autoFocus {...form.field('name')} />
      <TextField label="Username" name="username" autoComplete="off" autoCapitalize="none" spellCheck={false} {...form.field('username')} />
      <TextField label="Email" name="email" type="email" autoComplete="off" spellCheck={false} {...form.field('email')} />
      <SelectField label="Status" name="status" options={USER_STATUS_OPTIONS} {...form.field('status')} />
      <SubmitButton busy={create.running} busyLabel="Adding...">Add</SubmitButton>
    </PopoverForm>
  )
}
