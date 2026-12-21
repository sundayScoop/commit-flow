import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { useSignedInUserId } from '../../api/tidecloak/useSignedInUserId.ts'
import { searchUsers } from '../../api/tidecloak/users.ts'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { href } from '../../routing/href.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminSearch } from '../shared/useAdminSearch.ts'
import ManageRolesButton from './ManageRolesButton.tsx'
import DeleteUserButton from './DeleteUserButton.tsx'
import TideLinkCell from './TideLinkCell.tsx'
import UserTable, { type UserColumn } from './UserTable.tsx'

// The Users page's own columns: whether each user has linked a Tide account, or a link for them to do it; and
// giving them roles, which is how a user reaches a repo.
const USERS_PAGE_COLUMNS: readonly UserColumn[] = [
  { header: 'Tide', cell: user => <TideLinkCell user={user} /> },
  { header: 'Roles', cell: user => <ManageRolesButton user={user} /> },
]

// The page at /admin-dashboard/users, from the side menu: the users in TideCloak, paged, and searchable by name,
// username or email; a link to add one (AddUserPage), giving them roles, and deleting them.
export default function UsersPage() {
  const users = useAdminSearch(searchUsers)
  const signedInUserId = useSignedInUserId()

  // A change waiting for approval doesn't show in the list yet, so only an applied one is worth reloading for.
  function reloadIfApplied(outcome: WriteOutcome) {
    if (outcome === 'applied') users.reload()
  }

  return (
    <main className="page">
      <h1>Users</h1>

      <div className="toolbar">
        <SearchBar label="Search users" placeholder="Name, username or email" onSearch={users.search} busy={users.loading} />
        <a className="btn btn-secondary" href={href('/admin-dashboard/users/new')}>Add User</a>
      </div>

      <SearchResults
        search={users}
        empty={query => (query ? `No users match "${query}".` : 'There are no users yet.')}
        action="list users"
        forbidden={missingRoleMessage('view users', 'view-users')}
      >
        {items => (
          <UserTable
            users={items}
            extraColumns={USERS_PAGE_COLUMNS}
            // No Delete on your own row: deleting your own account would lock you out.
            actions={user => (user.id === signedInUserId
              ? <span className="message">You</span>
              : <DeleteUserButton user={user} onDeleted={reloadIfApplied} />)}
          />
        )}
      </SearchResults>
    </main>
  )
}
