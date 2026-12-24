import TabCount from '../../components/TabCount.tsx'
import { useAdminLoad } from '../shared/useAdminLoad.ts'
import { listRepoRoles } from './rolesApi.ts'

// The number of roles a repo has of its own, for its Roles tab.
export default function RepoRoleCount({ repoName }: { repoName: string }) {
  const { state } = useAdminLoad((admin, signal) => listRepoRoles(admin, repoName, signal))
  return <TabCount count={state.status === 'loaded' ? state.data.length : null} />
}
