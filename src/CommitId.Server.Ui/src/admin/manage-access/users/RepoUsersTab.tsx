import type { WriteOutcome } from '../../../api/tidecloak/changeRequests.ts'
import { PopoverButton } from '../../../components/Popover.tsx'
import SearchBar from '../../../components/SearchBar.tsx'
import SearchResults from '../../../components/SearchResults.tsx'
import { missingRoleMessage } from '../../shared/missingRoleMessage.ts'
import { useAdminSearch } from '../../shared/useAdminSearch.ts'
import UserTable from '../../users/UserTable.tsx'
import AddRepoUserForm from './AddRepoUserForm.tsx'
import { searchRepoUsers } from './repoUsersApi.ts'

// Manage Access tab: the users with access to the repo (holding its realm role), searchable and paged, and
// adding someone, which gives them the role.
export default function RepoUsersTab({ repoName }: { repoName: string }) {
  const users = useAdminSearch((admin, query, page) => searchRepoUsers(admin, repoName, query, page))

  // A pending change isn't in the list yet, so only an applied one is worth reloading for.
  function reloadIfApplied(outcome: WriteOutcome) {
    if (outcome === 'applied') users.reload()
  }

  return (
    <>
      <div className="toolbar">
        <SearchBar label="Search users" placeholder="Name, username or email" onSearch={users.search} busy={users.loading} />
        <PopoverButton label="Add User">
          <AddRepoUserForm repoName={repoName} onAdded={reloadIfApplied} />
        </PopoverButton>
      </div>

      <SearchResults
        search={users}
        empty={query => (query ? `No users with access match "${query}".` : `No one has access to ${repoName} yet.`)}
        action="list users with access"
        forbidden={missingRoleMessage("list this repo's users", 'view-realm', 'view-users')}
      >
        {items => <UserTable users={items} />}
      </SearchResults>
    </>
  )
}
