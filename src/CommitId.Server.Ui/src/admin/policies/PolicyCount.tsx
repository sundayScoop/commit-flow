import TabCount from '../../components/TabCount.tsx'
import { appliesInRepo } from './policy.ts'
import { usePolicies } from './usePolicies.ts'

// The number of policies that apply in a repo, for its Policies tab.
export default function PolicyCount({ repoName }: { repoName: string }) {
  const { state } = usePolicies()
  const applying = state.status === 'loaded' ? state.data.filter(policy => appliesInRepo(policy, repoName)) : null
  return <TabCount count={applying && applying.length} />
}
