import DataTable, { type Column } from '../../../components/DataTable.tsx'
import { PopoverButton } from '../../../components/Popover.tsx'
import SearchBar from '../../../components/SearchBar.tsx'
import SearchResults from '../../../components/SearchResults.tsx'
import type { RepoRole } from '../../repos/repo.ts'
import { missingRoleMessage } from '../../shared/missingRoleMessage.ts'
import { useAdminSearch } from '../../shared/useAdminSearch.ts'
import AddRepoRoleForm from './AddRepoRoleForm.tsx'
import { searchRepoRoles, type CreateRoleResult } from './repoRolesApi.ts'

const ROLE_COLUMNS: readonly Column<RepoRole>[] = [
  { header: 'Role', cell: role => role.name },
]

// Manage Access tab: the roles within the repo (developer, qa, ...), searchable and paged, and adding one: a
// ready-made one or the admin's own (AddRepoRoleForm).
export default function RepoRolesTab({ repoName }: { repoName: string }) {
  const roles = useAdminSearch((admin, query, page) => searchRepoRoles(admin, repoName, query, page))

  // A role waiting for approval isn't in the list yet, so only one that now exists is worth reloading for.
  function onCreated(results: CreateRoleResult[]) {
    if (results.some(result => result.outcome === 'applied')) roles.reload()
  }

  return (
    <>
      <div className="toolbar">
        <SearchBar label="Search roles" placeholder="Start of a role name" onSearch={roles.search} busy={roles.loading} />
        <PopoverButton label="Add Role">
          <AddRepoRoleForm repoName={repoName} onCreated={onCreated} />
        </PopoverButton>
      </div>

      <SearchResults
        search={roles}
        empty={query => (query ? `No roles start with "${query}".` : `${repoName} has no roles yet.`)}
        action="list roles"
        forbidden={missingRoleMessage('list roles', 'view-realm')}
      >
        {items => <DataTable rows={items} rowKey={role => role.roleName} columns={ROLE_COLUMNS} />}
      </SearchResults>
    </>
  )
}
