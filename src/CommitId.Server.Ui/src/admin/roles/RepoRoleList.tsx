import RoleList from './RoleList.tsx'
import { searchRepoRoles } from './rolesApi.ts'

// The roles within a repo (developer, qa, ...), and not the global ones: the Roles tab of the repo's Manage Access
// page. Its Add Role picks this repo, and leads back here. Its rows don't open Edit Role: roles are edited from the
// Roles page.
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
