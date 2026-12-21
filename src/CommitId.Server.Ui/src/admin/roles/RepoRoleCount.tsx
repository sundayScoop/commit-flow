import TabCount from '../../components/TabCount.tsx'
import { useAdminLoad } from '../shared/useAdminLoad.ts'
import { listRepoRoles } from './rolesApi.ts'

// How many roles a repo has of its own (not the global ones): the count on its Manage Access page's Roles tab, which
// lists them (RepoRoleList).
export default function RepoRoleCount({ repoName }: { repoName: string }) {
  const { state } = useAdminLoad((admin, signal) => listRepoRoles(admin, repoName, signal))
  return <TabCount count={state.status === 'loaded' ? state.data.length : null} />
}
