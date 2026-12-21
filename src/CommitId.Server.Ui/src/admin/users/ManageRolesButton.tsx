import { useState } from 'react'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { displayName, type TideCloakUser } from '../../api/tidecloak/users.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import { closeModal } from '../../components/closeModal.ts'
import DataTable from '../../components/DataTable.tsx'
import Modal from '../../components/Modal.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { roleLabel, type Role } from '../roles/role.ts'
import { ROLE_COLUMNS } from '../roles/roleColumns.ts'
import { searchRoles } from '../roles/rolesApi.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminAction } from '../shared/useAdminAction.ts'
import { useAdminLoad } from '../shared/useAdminLoad.ts'
import { useAdminSearch } from '../shared/useAdminSearch.ts'
import WriteOutcomeMessage from '../shared/WriteOutcomeMessage.tsx'
import { assignRole, listUserRoleNames } from './userRolesApi.ts'

// Roles per page in the modal: few enough that it fits on the screen without scrolling.
const ROLE_PAGE_SIZE = 8

// A row's "Manage Roles" button, and the modal it opens: find roles, within a repo or global, and give them to the
// user; a role the user has already says so instead. The modal stays open, so several can be given in a row; one
// waiting for approval comes with a way to the Approvals page.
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
  const roles = useAdminSearch(searchRoles, { pageSize: ROLE_PAGE_SIZE })
  // Roles the user had when the modal opened, by realm role name: their rows don't offer Assign.
  const held = useAdminLoad((admin, signal) => listUserRoleNames(admin, user.id, signal))
  // Roles given while the modal is open, by realm role name, so their row says how it went instead of offering
  // Assign again.
  const [assigned, setAssigned] = useState<ReadonlyMap<string, WriteOutcome>>(new Map())
  const assign = useAdminAction((admin, role: Role) => assignRole(admin, user.id, role), {
    onDone: (outcome, role) => setAssigned(previous => new Map(previous).set(role.realmRoleName, outcome)),
  })

  // An Assign button; or, if the user has the role, or was given it here, that they have it or how giving it went.
  // Assign waits for the user's roles to load, so it isn't offered for one they have.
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
      {/* The modal's title says what the search is for, so its label is for screen readers only. */}
      <SearchBar
        label="Find a role"
        hideLabel
        placeholder="Role or repo name"
        onSearch={roles.search}
        busy={roles.loading}
        autoFocus
      />
      {held.state.status === 'failed' && (
        <ApiErrorMessage
          error={held.state.error}
          action={`load the roles ${name} has`}
          forbidden={missingRoleMessage("see users' roles", 'view-users')}
        />
      )}

      <SearchResults
        search={roles}
        empty={query => (query ? `No roles or repos start with "${query}".` : 'There are no roles yet.')}
        action="list roles"
        forbidden={missingRoleMessage('list roles', 'view-realm')}
      >
        {items => <DataTable rows={items} rowKey={role => role.realmRoleName} columns={ROLE_COLUMNS} actions={action} />}
      </SearchResults>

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
