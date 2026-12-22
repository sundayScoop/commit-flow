import RoleList from './RoleList.tsx'
import { searchRoleGroups } from './rolesApi.ts'

// The Roles page: every role, each opening its Edit Role page.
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
