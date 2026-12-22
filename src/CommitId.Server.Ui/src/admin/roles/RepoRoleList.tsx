import RoleList from './RoleList.tsx'
import { searchRepoRoles } from './rolesApi.ts'

// A repo's Roles tab: its own roles, not the global ones.
export default function RepoRoleList({ repoName }: { repoName: string }) {
  return (
    <RoleList
      search={(admin, query, page) => searchRepoRoles(admin, repoName, query, page)}
      searchPlaceholder="Start of a role name"
      noRoles={`${repoName} has no roles yet.`}
      repoName={repoName}
    />
  )
}
