import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { deleteUser, displayName, type TideCloakUser } from '../../api/tidecloak/users.ts'
import ConfirmWriteButton from '../shared/ConfirmWriteButton.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'

type DeleteUserButtonProps = {
  user: TideCloakUser
  /** The modal closed after a successful delete: reload the list if it applied. */
  onDeleted: (outcome: WriteOutcome) => void
}

// A row's "Delete" button, and the modal that asks to confirm, deletes, and says how it went.
export default function DeleteUserButton({ user, onDeleted }: DeleteUserButtonProps) {
  const name = displayName(user)

  return (
    <ConfirmWriteButton
      label="Delete"
      aria-label={`Delete ${name}`}
      title={`Delete ${name}?`}
      question={
        <>
          This deletes {name}'s account{name === user.username ? '' : ` (${user.username})`} and their access to every
          repo. It can't be undone.
        </>
      }
      confirmLabel="Delete user"
      busyLabel="Deleting..."
      run={admin => deleteUser(admin, user.id)}
      applied={<>Deleted {name}.</>}
      pending={<>Deleting {name} is waiting for approval. They keep their account until it's approved.</>}
      failedAction={`delete ${name}`}
      forbidden={missingRoleMessage('delete users', 'manage-users')}
      onDone={onDeleted}
    />
  )
}
