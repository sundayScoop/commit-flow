import DataTable, { type Column } from '../../components/DataTable.tsx'
import { PopoverButton } from '../../components/Popover.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import type { RepoRole } from '../repos/repo.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminSearch } from '../shared/useAdminSearch.ts'
import AddRepoRoleForm from './AddRepoRoleForm.tsx'
import { searchRepoRoles, type CreateRoleResult } from './repoRolesApi.ts'

const ROLE_COLUMNS: readonly Column<RepoRole>[] = [
  { header: 'Role', cell: role => role.name },
]

// TODO(scoping): this UI came from Manage Access's Roles tab, which was told its repo by the URL
// (/admin-dashboard/manage-access/<repo>). This page has no repo, so everything below is scoped to
// PLACEHOLDER_REPO_NAME and doesn't fully work yet. Decide later how the page scopes roles — a repo picker, a URL
// parameter, or a repo-agnostic list (searchRepoRoleNames in repoRolesApi.ts lists role names across every repo) —
// then pass the real repo through and drop the placeholder.
const PLACEHOLDER_REPO_NAME = 'todo-repo'

// The page at /admin-dashboard/roles, from the side menu: the roles within the repo, searchable and paged, and
// adding one: a ready-made one or the admin's own (AddRepoRoleForm).
export default function RolesPage() {
  const roles = useAdminSearch((admin, query, page) => searchRepoRoles(admin, PLACEHOLDER_REPO_NAME, query, page))

  // A role waiting for approval isn't in the list yet, so only one that now exists is worth reloading for.
  function onCreated(results: CreateRoleResult[]) {
    if (results.some(result => result.outcome === 'applied')) roles.reload()
  }

  return (
    <main className="page">
      <h1>Roles</h1>

      <div className="toolbar">
        <SearchBar label="Search roles" placeholder="Start of a role name" onSearch={roles.search} busy={roles.loading} />
        {/* TODO(scoping): Add Role adds roles to PLACEHOLDER_REPO_NAME; see the note above. */}
        <PopoverButton label="Add Role">
          <AddRepoRoleForm repoName={PLACEHOLDER_REPO_NAME} onCreated={onCreated} />
        </PopoverButton>
      </div>

      <SearchResults
        search={roles}
        empty={query => (query ? `No roles start with "${query}".` : `${PLACEHOLDER_REPO_NAME} has no roles yet.`)}
        action="list roles"
        forbidden={missingRoleMessage('list roles', 'view-realm')}
      >
        {items => <DataTable rows={items} rowKey={role => role.roleName} columns={ROLE_COLUMNS} />}
      </SearchResults>
    </main>
  )
}
