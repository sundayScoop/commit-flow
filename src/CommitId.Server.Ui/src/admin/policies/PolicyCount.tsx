import TabCount from '../../components/TabCount.tsx'
import { appliesInRepo } from './policy.ts'
import { usePolicies } from './usePolicies.ts'

// How many policies apply in a repo: the count on its Manage Access page's Policies tab, which lists them (PolicyList).
export default function PolicyCount({ repoName }: { repoName: string }) {
  const { state } = usePolicies()
  const applying = state.status === 'loaded' ? state.data.filter(policy => appliesInRepo(policy, repoName)) : null
  return <TabCount count={applying && applying.length} />
}
