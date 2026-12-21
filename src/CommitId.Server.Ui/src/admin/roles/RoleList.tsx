import DataTable, { type RowLink } from '../../components/DataTable.tsx'
import { listText } from '../../components/listText.ts'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminSearch, type AdminPageLoader } from '../shared/useAdminSearch.ts'
import { roleKeyText, scopeLabel, type RoleGroup } from './role.ts'
import { ROLE_GROUP_COLUMNS } from './roleColumns.ts'
import { addRoleHref, editRoleHref } from './roleHrefs.ts'

type RoleListProps = {
  /** Finds the roles to list, one row per role: one of rolesApi.ts's searches. */
  search: AdminPageLoader<RoleGroup>
  /** The search box's placeholder: what a search matches. */
  searchPlaceholder: string
  /** What to say when there are no roles to list at all. */
  noRoles: string
  /** The repo whose Roles tab this list is, if it is one: the Add Role and Edit Role pages open from it, and back to it. */
  repoName?: string
}

// Roles, searchable and paged, one row per role with the places it applies, each row opening its Edit Role page,
// and a link to add one (AddRolePage). Which roles is up to the caller: every one, with every repo it's in, on the
// Roles page (RolesPage.tsx); a repo's own on its Manage Access page (RepoRoleList.tsx).
export default function RoleList({ search, searchPlaceholder, noRoles, repoName }: RoleListProps) {
  const roles = useAdminSearch(search)
  const editLink = (group: RoleGroup): RowLink => ({
    href: editRoleHref(group, repoName),
    label: `Edit ${group.name} (${listText(group.scopes.map(scopeLabel))})`,
  })

  return (
    <>
      <div className="toolbar">
        <SearchBar label="Search roles" placeholder={searchPlaceholder} onSearch={roles.search} busy={roles.loading} />
        <a className="btn btn-secondary" href={addRoleHref(repoName)}>Add Role</a>
      </div>

      <SearchResults
        search={roles}
        empty={query => (query ? `No roles match "${query}".` : noRoles)}
        action="list roles"
        forbidden={missingRoleMessage('list roles', 'view-realm')}
      >
        {items => <DataTable rows={items} rowKey={roleKeyText} columns={ROLE_GROUP_COLUMNS} rowLink={editLink} />}
      </SearchResults>
    </>
  )
}
