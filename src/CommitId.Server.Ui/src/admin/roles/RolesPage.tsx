import RoleList from './RoleList.tsx'
import { searchRoleGroups } from './rolesApi.ts'

// The page at /admin-dashboard/roles, from the side menu: every role, within repos or global, one row each with every
// repo it's in (RoleList), narrowed to one repo's own roles if one is picked. Each row opens the role's Edit Role
// page: this is where roles are edited from. A repo's Manage Access page lists only its own (RepoRoleList). Add Role
// here opens the Add Role page with no repo picked.
export default function RolesPage() {
  return (
    <main className="page">
      <h1>Roles</h1>
      <RoleList
        search={searchRoleGroups}
        searchPlaceholder="Role or repo name"
        noRoles="There are no roles yet."
        repoFilter
        editLinks
      />
    </main>
  )
}
