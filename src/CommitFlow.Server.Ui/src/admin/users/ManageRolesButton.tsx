import { useState } from 'react'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { displayName, type TideCloakUser } from '../../api/tidecloak/users.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import { closeModal } from '../../components/closeModal.ts'
import Modal from '../../components/Modal.tsx'
import { roleLabel, type Role } from '../roles/role.ts'
import RoleSearch from '../roles/RoleSearch.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminAction } from '../shared/useAdminAction.ts'
import { useAdminLoad } from '../shared/useAdminLoad.ts'
import WriteOutcomeMessage from '../shared/WriteOutcomeMessage.tsx'
import { assignRole, listUserRoleNames } from './userRolesApi.ts'

// Opens a modal to find roles and give them to a user.
export default function ManageRolesButton({ user }: { user: TideCloakUser }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        className="btn btn-secondary btn-small"
        type="button"
        aria-label={`Manage roles for ${displayName(user)}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Manage Roles
      </button>
      {open && <ManageRolesModal user={user} onClose={() => setOpen(false)} />}
    </>
  )
}

function ManageRolesModal({ user, onClose }: { user: TideCloakUser; onClose: () => void }) {
  const name = displayName(user)
  // Roles the user had when the modal opened, by realm role name: their rows don't offer Assign.
  const held = useAdminLoad((admin, signal) => listUserRoleNames(admin, user.id, signal))
  // Roles given while the modal is open, so their rows say how it went.
  const [assigned, setAssigned] = useState<ReadonlyMap<string, WriteOutcome>>(new Map())
  const assign = useAdminAction((admin, role: Role) => assignRole(admin, user.id, role), {
    onDone: (outcome, role) => setAssigned(previous => new Map(previous).set(role.realmRoleName, outcome)),
  })

  // A role's Assign button, or its status if the user has it.
  function action(role: Role) {
    const outcome = assigned.get(role.realmRoleName)
    const hadIt = held.state.status === 'loaded' && held.state.data.has(role.realmRoleName)
    if (outcome === 'applied' || hadIt) return <>Assigned</>
    if (outcome === 'pending-approval') return <>Awaiting approval</>

    const assigningThis = assign.state.status === 'running' && assign.state.input.realmRoleName === role.realmRoleName
    return (
      <button
        className="btn btn-secondary btn-small"
        type="button"
        aria-label={`Assign ${roleLabel(role)} to ${name}`}
        disabled={assign.running || held.state.status === 'loading'}
        onClick={() => void assign.run(role)}
      >
        {assigningThis ? 'Assigning...' : 'Assign'}
      </button>
    )
  }

  return (
    <Modal title={`Manage roles for ${name}`} onClose={onClose}>
      <RoleSearch action={action} />
      {held.state.status === 'failed' && (
        <ApiErrorMessage
          error={held.state.error}
          action={`load the roles ${name} has`}
          forbidden={missingRoleMessage("see users' roles", 'view-users')}
        />
      )}

      <WriteOutcomeMessage
        state={assign.state}
        applied={role => <>{name} now has {roleLabel(role)}.</>}
        pending={role => (
          <><strong>Giving {name} {roleLabel(role)} is waiting for approval.</strong> Approve it on the Approvals page.</>
        )}
        blocked={role => (
          <>
            <strong>{name} has changes waiting for approval.</strong> Approve or deny them on the Approvals page first,
            then assign {roleLabel(role)} again.
          </>
        )}
        failedAction={role => `give ${name} ${roleLabel(role)}`}
        forbidden={missingRoleMessage('assign roles', 'manage-users')}
      />

      <div className="modal-actions">
        <button className="btn btn-primary" type="button" onClick={e => closeModal(e.currentTarget)}>
          Close
        </button>
      </div>
    </Modal>
  )
}
